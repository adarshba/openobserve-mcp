export const PROGRAM_NAME = "openobserve-mcp";

export const MAX_RESPONSE_BYTES = 1024 * 1024;
export const MAX_CACHE_ENTRY_BYTES = 512 * 1024;
export const SCHEMA_CACHE_TTL_SECONDS = 600;

export const HOUR_MS = 60 * 60 * 1000;
export const SIX_HOURS_MS = 6 * HOUR_MS;
export const SEVEN_DAYS_MS = 7 * 24 * HOUR_MS;

export const RAW_CAP = 200;
export const BUCKET_LIMIT = 500;
export const SAMPLE_SLICES = 5;
export const SAMPLE_SLICE_SIZE = 200;
export const SAMPLE_SIZE = 50;

export const FROM_RE = /\bfrom\b/i;
export const WHERE_RE = /\bwhere\b/i;
export const ORDER_BY_RE = /\border\s+by\b/i;
export const LIMIT_RE = /\blimit\b/i;
export const GROUP_BY_RE = /\bgroup\s+by\b/i;
export const FROM_TABLE_RE = /\bfrom\s+[`"]?(\w+)[`"]?/i;
export const AGGREGATE_FN_RE = /\b(count|sum|avg|min|max|histogram)\s*\(/i;
export const ERROR_LEVEL_RE = /\b(level|severity|log_level)\s*=\s*['"]?(error|ERROR|FATAL|fatal)/i;
export const LEVEL_FIELD_CANDIDATES = ["level", "severity", "log_level"];

export const SCRIPT_MAX_LOG_LINES = 1000;
export const SCRIPT_MAX_STACK_BYTES = 64 * 1024;
export const WASM_PAGE_BYTES = 64 * 1024;
export const QUICKJS_INITIAL_PAGES = 256;
export const SCRIPT_PRELUDE = `
globalThis.o2 = new Proxy({}, {
  get: (_, name) => name === "then" ? undefined : async (args) => JSON.parse(await __call(String(name), JSON.stringify(args ?? {}))),
});
globalThis.console = {
  log: (...values) => __log(values.map((v) => typeof v === "string" ? v : JSON.stringify(v)).join(" ")),
};
`;
