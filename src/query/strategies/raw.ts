import type { O2Instance } from "../../client/instance.js";
import type { InstanceQueryResult } from "$types";
import { RAW_CAP } from "$constants";

export async function runRawStrategy(
  instance: O2Instance,
  sql: string,
  startTime: number,
  endTime: number,
  from: number,
  limit: number,
  trackTotalHits = false,
): Promise<InstanceQueryResult> {
  const start = Date.now();
  const size = Math.min(limit, RAW_CAP);

  try {
    const [data, total] = await Promise.all([
      instance.queryLogs({ sql, startTime, endTime, from, size }),
      trackTotalHits
        ? instance.queryLogs({ sql, startTime, endTime, size: 1, trackTotalHits }).then((count) => count.total)
        : undefined,
    ]);

    const hasMore = total === undefined ? data.hits.length === size : total > from + data.hits.length;

    return {
      instanceId: instance.id,
      instanceName: instance.name,
      success: true,
      meta: {
        strategy: "raw",
        totalLogs: total ?? data.total,
        timeRangeMs: endTime - startTime,
        queryTimeMs: Date.now() - start,
        truncated: size < limit,
      },
      view: { type: "full", logs: data.hits, hasMore },
    };
  } catch (err) {
    return {
      instanceId: instance.id,
      instanceName: instance.name,
      success: false,
      error: String(err),
    };
  }
}
