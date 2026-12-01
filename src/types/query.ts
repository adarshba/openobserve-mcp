import type { z } from "zod";
import type {
  QueryResultSchema,
  StreamFieldInfoSchema,
  StreamInfoSchema,
  GranularitySchema,
  TimeBucketSchema,
  LogEntrySchema,
  QueryMetaSchema,
  TimelineViewSchema,
  SamplesViewSchema,
  FullViewSchema,
  QueryViewSchema,
  InstanceQueryResultSchema,
} from "$schema";

export type LogQuery = {
  sql: string;
  startTime: number;
  endTime: number;
  from?: number;
  size?: number;
  trackTotalHits?: boolean;
  useCache?: boolean;
};

export type QueryResult = z.infer<typeof QueryResultSchema>;

export type StreamFieldInfo = z.infer<typeof StreamFieldInfoSchema>;

export type StreamInfo = z.infer<typeof StreamInfoSchema>;

export type PaginationCursor = {
  instanceOffsets: Record<string, number>;
  limit: number;
};

export type Granularity = z.infer<typeof GranularitySchema>;

export type SampleStrategy = "recent" | "diverse" | "errors";

export type QueryIntent =
  | { kind: "aggregate"; granularity: Granularity }
  | { kind: "sample"; strategy: SampleStrategy }
  | { kind: "raw" }
  | { kind: "passthrough" };

export type TimeBucket = z.infer<typeof TimeBucketSchema>;

export type LogEntry = z.infer<typeof LogEntrySchema>;

export type QueryMeta = z.infer<typeof QueryMetaSchema>;

export type TimelineView = z.infer<typeof TimelineViewSchema>;

export type SamplesView = z.infer<typeof SamplesViewSchema>;

export type FullView = z.infer<typeof FullViewSchema>;

export type QueryView = z.infer<typeof QueryViewSchema>;

export type InstanceQueryResult = z.infer<typeof InstanceQueryResultSchema>;
