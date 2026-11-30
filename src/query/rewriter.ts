import type { O2Instance } from "../client/instance.js";
import type { Granularity } from "$types";
import {
  ERROR_LEVEL_RE,
  FROM_RE,
  FROM_TABLE_RE,
  GROUP_BY_RE,
  LEVEL_FIELD_CANDIDATES,
  LIMIT_RE,
  ORDER_BY_RE,
  WHERE_RE,
} from "$constants";

export async function rewriteToAggregate(
  sql: string,
  granularity: Granularity,
  instance: O2Instance,
  org?: string,
): Promise<string> {
  const interval = granularity === "day" ? "1 day" : "1 hour";

  const fromIdx = sql.search(FROM_RE);
  if (fromIdx === -1) throw new Error(`Cannot rewrite SQL: no FROM clause found`);

  const fromClause = extractFromClause(sql, fromIdx);
  const whereClause = extractWhereClause(sql);
  const errorExpr = await buildErrorCountExpr(sql, instance, org);

  const parts = [
    `SELECT histogram(_timestamp, '${interval}') AS ts,`,
    `       COUNT(*) AS count,`,
    `       ${errorExpr} AS error_count`,
    fromClause,
  ];

  if (whereClause) {
    parts.push(whereClause);
  }

  parts.push(`GROUP BY ts`);
  parts.push(`ORDER BY ts ASC`);

  return parts.join("\n");
}

function extractFromClause(sql: string, fromIdx: number): string {
  const after = sql.slice(fromIdx);
  const terminators = [
    after.search(WHERE_RE),
    after.search(ORDER_BY_RE),
    after.search(LIMIT_RE),
    after.search(GROUP_BY_RE),
  ].filter((i) => i > 0);
  const end = terminators.length > 0 ? Math.min(...terminators) : after.length;
  return after.slice(0, end).trim();
}

function extractWhereClause(sql: string): string | null {
  const whereIdx = sql.search(WHERE_RE);
  if (whereIdx === -1) return null;
  const after = sql.slice(whereIdx);
  const terminators = [
    after.search(ORDER_BY_RE),
    after.search(LIMIT_RE),
    after.search(GROUP_BY_RE),
  ].filter((i) => i > 0);
  const end = terminators.length > 0 ? Math.min(...terminators) : after.length;
  return after.slice(0, end).trim();
}

async function buildErrorCountExpr(
  sql: string,
  instance: O2Instance,
  org?: string,
): Promise<string> {
  const m = sql.match(ERROR_LEVEL_RE);
  if (m) {
    return `COUNT(*) FILTER (WHERE ${m[1]} = '${m[2]}')`;
  }

  const stream = extractStreamName(sql);
  if (stream) {
    const fields = await instance.getStreamFields(stream, org);
    const levelField = LEVEL_FIELD_CANDIDATES.find((f) => fields.includes(f));
    if (levelField) {
      return `COUNT(*) FILTER (WHERE ${levelField} = 'error' OR ${levelField} = 'ERROR')`;
    }
  }

  return `0`;
}

function extractStreamName(sql: string): string | null {
  const m = sql.match(FROM_TABLE_RE);
  return m ? m[1] : null;
}
