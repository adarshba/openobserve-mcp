import type { z } from "zod";
import type {
  RunScriptResultSchema,
  BatchQueryResultSchema,
  StreamSchemaEntrySchema,
  GetStreamSchemaResultSchema,
  GetLogsAroundResultSchema,
  InstanceStreamsResultSchema,
  SearchLogsResultSchema,
} from "$schema";

export type ToolCall = (args: unknown) => Promise<Record<string, unknown>>;

export type Tool = {
  title: string;
  description: string;
  inputSchema: z.ZodObject;
  outputSchema: z.ZodObject;
  call: ToolCall;
};

export type RunScriptResult = z.infer<typeof RunScriptResultSchema>;

export type BatchQueryResult = z.infer<typeof BatchQueryResultSchema>;

export type StreamSchemaEntry = z.infer<typeof StreamSchemaEntrySchema>;

export type GetStreamSchemaResult = z.infer<typeof GetStreamSchemaResultSchema>;

export type GetLogsAroundResult = z.infer<typeof GetLogsAroundResultSchema>;

export type InstanceStreamsResult = z.infer<typeof InstanceStreamsResultSchema>;

export type SearchLogsResult = z.infer<typeof SearchLogsResultSchema>;
