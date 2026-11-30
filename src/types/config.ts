export type OptionalAuthToken = string | undefined;

export type CachingConfig = {
  enabled: boolean;
  ttl: number;
  maxSize: number;
};

export type BatchingConfig = {
  maxConcurrent: number;
  maxBatchSize: number;
  timeout: number;
};

export type CodeModeConfig = {
  enabled: boolean;
  timeout: number;
  memoryLimit: number;
  maxCalls: number;
};

export type ResolvedInstance = {
  id: string;
  name: string;
  url: string;
  defaults: { org: string; streams: string[]; timeout: number; maxResults: number };
  capabilities: ("logs" | "traces" | "metrics")[];
  tags: string[];
  authToken: string;
};

export type ResolvedConfig = {
  version: string;
  instances: ResolvedInstance[];
  batching: BatchingConfig;
  caching: CachingConfig;
  codeMode: CodeModeConfig;
};

export type ConfigResolutionResult = {
  config: ResolvedConfig;
  warnings: string[];
};
