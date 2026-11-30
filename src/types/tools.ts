import type { StreamFieldInfo, StreamInfo, InstanceQueryResult, QueryResult } from "./query.js";

export type BatchQueryResult = {
  index: number;
  instanceId: string;
  success: boolean;
  data?: QueryResult;
  error?: string;
};

export type StreamSchemaEntry = {
  stream: string;
  success: boolean;
  schema?: StreamFieldInfo[];
  error?: string;
};

export type GetStreamSchemaResult = {
  instanceId: string;
  instanceName: string;
  schemas: StreamSchemaEntry[];
};

export type GetLogsAroundResult = {
  instanceId: string;
  instanceName: string;
  success: boolean;
  logs?: Record<string, unknown>[];
  total?: number;
  took?: number;
  error?: string;
};

export type InstanceStreamsResult = {
  instanceId: string;
  instanceName: string;
  success: boolean;
  streams?: StreamInfo[];
  error?: string;
};

export type SearchLogsResult = {
  strategy: string;
  results: InstanceQueryResult[];
  cursor?: string;
  hasMore: boolean;
};
