import { analyzeSql } from "./analyzer.js";
import type { QueryIntent, SampleStrategy } from "$types";
import { HOUR_MS, SEVEN_DAYS_MS, SIX_HOURS_MS } from "$constants";

export function selectStrategy(
  sql: string,
  startTime: number,
  endTime: number,
): QueryIntent {
  const { isAggregate, filtersErrors } = analyzeSql(sql);

  if (isAggregate) {
    return { kind: "passthrough" };
  }

  const rangeMs = endTime - startTime;

  if (rangeMs > SEVEN_DAYS_MS) {
    return { kind: "aggregate", granularity: "day" };
  }

  if (rangeMs > SIX_HOURS_MS) {
    return { kind: "aggregate", granularity: "hour" };
  }

  if (rangeMs > HOUR_MS) {
    const strategy: SampleStrategy = filtersErrors ? "errors" : "diverse";
    return { kind: "sample", strategy };
  }

  return { kind: "raw" };
}
