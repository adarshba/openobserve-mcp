import type { O2Instance } from "../../client/instance.js";
import { reservoirSample } from "../sampler.js";
import type { SampleStrategy, InstanceQueryResult } from "$types";
import { SAMPLE_SIZE, SAMPLE_SLICE_SIZE, SAMPLE_SLICES } from "$constants";

export async function runSampleStrategy(
  instance: O2Instance,
  sql: string,
  startTime: number,
  endTime: number,
  strategy: SampleStrategy,
): Promise<InstanceQueryResult> {
  const start = Date.now();
  const bounds = Array.from({ length: SAMPLE_SLICES + 1 }, (_, i) =>
    Math.round(startTime + ((endTime - startTime) * i) / SAMPLE_SLICES),
  );

  try {
    const pages = await Promise.all(
      bounds.slice(1).map((sliceEnd, i) =>
        instance.queryLogs({ sql, startTime: bounds[i], endTime: sliceEnd, from: 0, size: SAMPLE_SLICE_SIZE }),
      ),
    );
    const hits = pages.flatMap((page) => page.hits);

    const { samples, diversity } = reservoirSample(hits, SAMPLE_SIZE, strategy);

    return {
      instanceId: instance.id,
      instanceName: instance.name,
      success: true,
      meta: {
        strategy: "sample",
        totalLogs: hits.length,
        timeRangeMs: endTime - startTime,
        queryTimeMs: Date.now() - start,
        truncated: pages.some((page) => page.hits.length === SAMPLE_SLICE_SIZE),
      },
      view: { type: "samples", logs: samples, diversity },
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
