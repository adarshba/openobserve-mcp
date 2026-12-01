import { z } from "zod";

export const QueryResponseSchema = z.object({
  took: z.number().default(0),
  hits: z.array(z.record(z.string(), z.unknown())).default([]),
  total: z.number().default(0),
  from: z.number().default(0),
  size: z.number().default(0),
  scan_size: z.number().default(0),
});

export const StreamStatsSchema = z.object({
  doc_num: z.number().default(0),
  storage_size: z.number().default(0),
});

export const StreamItemSchema = z.object({
  name: z.string(),
  stream_type: z.string().default(""),
  storage_type: z.string().default(""),
  stats: StreamStatsSchema.optional(),
});

export const StreamsResponseSchema = z.object({
  list: z.array(StreamItemSchema).default([]),
});

export const StreamFieldInfoSchema = z.object({
  name: z.string(),
  type: z.string(),
});

export const StreamSchemaResponseSchema = z.object({
  schema: z.array(StreamFieldInfoSchema).default([]),
});

export const AuthConfigSchema = z.object({
  type: z.literal("env"),
  envVar: z.string(),
});

export const InstanceDefaultsSchema = z.object({
  org: z.string().default("default"),
  streams: z.array(z.string()).default(["default"]),
  timeout: z.number().default(30000),
  maxResults: z.number().default(1000),
});

export const InstanceConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.url(),
  auth: AuthConfigSchema,
  defaults: InstanceDefaultsSchema.prefault({}),
  capabilities: z
    .array(z.enum(["logs", "traces", "metrics"]))
    .default(["logs"]),
  tags: z.array(z.string()).default([]),
});

export const BatchingConfigSchema = z.object({
  maxConcurrent: z.number().default(5),
  maxBatchSize: z.number().default(100),
  timeout: z.number().default(60000),
});

export const CachingConfigSchema = z.object({
  enabled: z.boolean().default(true),
  ttl: z.number().default(300),
  maxSize: z.number().default(1000),
});

export const CodeModeConfigSchema = z.object({
  enabled: z.boolean().default(false),
  timeout: z.number().default(30000),
  memoryLimit: z.number().min(16 * 1024 * 1024).default(64 * 1024 * 1024),
  maxCalls: z.number().default(50),
});

export const ServerConfigSchema = z.object({
  version: z.string().default("1.0.0"),
  instances: z.array(InstanceConfigSchema).min(1),
  batching: BatchingConfigSchema.prefault({}),
  caching: CachingConfigSchema.prefault({}),
  codeMode: CodeModeConfigSchema.prefault({}),
});

export const SearchLogsInputSchema = z.object({
  instances: z.array(z.string()).min(1).describe("Instance IDs to query"),
  sql: z.string().describe("SQL query to execute"),
  startTime: z.string().describe("Start time (ISO 8601 or Unix ms)"),
  endTime: z.string().describe("End time (ISO 8601 or Unix ms)"),
  limit: z.number().optional().default(100).describe("Results per instance (applies to raw strategy only)"),
  trackTotalHits: z.boolean().optional().default(false).describe("Compute exact total hit count; slower on large streams"),
  cursor: z.string().optional().describe("Pagination cursor from previous response"),
  bypassCache: z.boolean().optional().default(false).describe("Skip cache lookup"),
});

export const BatchQueryInputSchema = z.object({
  queries: z
    .array(
      z.object({
        instanceId: z.string(),
        sql: z.string(),
        startTime: z.string(),
        endTime: z.string(),
        limit: z.number().optional().default(100),
      }),
    )
    .min(1)
    .describe("Array of queries to execute"),
});

export const GetLogsAroundInputSchema = z.object({
  instance: z.string().describe("Instance ID to query"),
  stream: z.string().describe("Stream name to search"),
  timestamp: z.string().describe("Anchor timestamp (ISO 8601 or Unix ms)"),
  size: z.number().optional().default(20).describe("Total number of records to return around the anchor"),
});

export const GetStreamSchemaInputSchema = z.object({
  instance: z.string().describe("Instance ID to query"),
  streams: z
    .union([z.string(), z.array(z.string()).min(1)])
    .describe("Stream name or array of stream names to get schemas for"),
});

export const ListInstancesInputSchema = z.object({
  tags: z.array(z.string()).optional().describe("Filter by tags"),
  capability: z
    .string()
    .optional()
    .describe("Filter by capability (logs, traces, metrics)"),
});

export const ListStreamsInputSchema = z.object({
  instances: z.array(z.string()).min(1).describe("Instance IDs to query"),
});

export const RunScriptInputSchema = z.object({
  code: z.string().min(1).describe("Body of an async JavaScript function; return a JSON-serialisable value"),
});

export const QueryResultSchema = z.object({
  took: z.number(),
  hits: z.array(z.record(z.string(), z.unknown())),
  total: z.number(),
  from: z.number(),
  size: z.number(),
  scanSize: z.number(),
});

export const StreamInfoSchema = z.object({
  name: z.string(),
  streamType: z.string(),
  storageType: z.string(),
  stats: z.object({
    docNum: z.number(),
    storageSize: z.number(),
  }),
});

export const GranularitySchema = z.enum(["hour", "day"]);

export const QueryStrategySchema = z.enum(["aggregate", "sample", "raw", "passthrough"]);

export const TimeBucketSchema = z.object({
  ts: z.string(),
  count: z.number(),
  errorCount: z.number(),
});

export const LogEntrySchema = z.record(z.string(), z.unknown());

export const QueryMetaSchema = z.object({
  strategy: QueryStrategySchema,
  granularity: GranularitySchema.optional(),
  totalLogs: z.number(),
  timeRangeMs: z.number(),
  queryTimeMs: z.number(),
  truncated: z.boolean(),
});

export const TimelineViewSchema = z.object({
  type: z.literal("timeline"),
  buckets: z.array(TimeBucketSchema),
});

export const SamplesViewSchema = z.object({
  type: z.literal("samples"),
  logs: z.array(LogEntrySchema),
  diversity: z.number(),
});

export const FullViewSchema = z.object({
  type: z.literal("full"),
  logs: z.array(LogEntrySchema),
  hasMore: z.boolean(),
});

export const QueryViewSchema = z.discriminatedUnion("type", [TimelineViewSchema, SamplesViewSchema, FullViewSchema]);

export const InstanceQueryResultSchema = z.object({
  instanceId: z.string(),
  instanceName: z.string(),
  success: z.boolean(),
  meta: QueryMetaSchema.optional(),
  view: QueryViewSchema.optional(),
  error: z.string().optional(),
});

export const SearchLogsResultSchema = z.object({
  strategy: QueryStrategySchema,
  results: z.array(InstanceQueryResultSchema),
  cursor: z.string().optional(),
  hasMore: z.boolean(),
});

export const BatchQueryResultSchema = z.object({
  index: z.number(),
  instanceId: z.string(),
  success: z.boolean(),
  data: QueryResultSchema.optional(),
  error: z.string().optional(),
});

export const BatchQueryOutputSchema = z.object({
  results: z.array(BatchQueryResultSchema),
});

export const ListInstancesOutputSchema = z.object({
  instances: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      url: z.string(),
      capabilities: z.array(z.string()),
      tags: z.array(z.string()),
    }),
  ),
});

export const InstanceStreamsResultSchema = z.object({
  instanceId: z.string(),
  instanceName: z.string(),
  success: z.boolean(),
  streams: z.array(StreamInfoSchema).optional(),
  error: z.string().optional(),
});

export const ListStreamsOutputSchema = z.object({
  results: z.array(InstanceStreamsResultSchema),
});

export const StreamSchemaEntrySchema = z.object({
  stream: z.string(),
  success: z.boolean(),
  schema: z.array(StreamFieldInfoSchema).optional(),
  error: z.string().optional(),
});

export const GetStreamSchemaResultSchema = z.object({
  instanceId: z.string(),
  instanceName: z.string(),
  schemas: z.array(StreamSchemaEntrySchema),
});

export const GetLogsAroundResultSchema = z.object({
  instanceId: z.string(),
  instanceName: z.string(),
  success: z.boolean(),
  logs: z.array(LogEntrySchema).optional(),
  total: z.number().optional(),
  took: z.number().optional(),
  error: z.string().optional(),
});

export const RunScriptResultSchema = z.object({
  success: z.boolean(),
  result: z.unknown().optional(),
  error: z.string().optional(),
  logs: z.array(z.string()),
});
