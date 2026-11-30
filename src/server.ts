import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ResolvedConfig, SearchLogsResult, GetStreamSchemaResult } from "$types";
import { InstancePool } from "./client/pool.js";
import { QueryCache } from "./cache.js";
import {
  SearchLogsInputSchema,
  BatchQueryInputSchema,
  ListInstancesInputSchema,
  ListStreamsInputSchema,
  GetStreamSchemaInputSchema,
  GetLogsAroundInputSchema,
  RunScriptInputSchema,
} from "$schema";
import { createSearchLogsHandler } from "./tools/search-logs.js";
import { createBatchQueryHandler } from "./tools/batch-query.js";
import { createListInstancesHandler } from "./tools/list-instances.js";
import { createListStreamsHandler } from "./tools/list-streams.js";
import { createGetStreamSchemaHandler } from "./tools/get-stream-schema.js";
import { createGetLogsAroundHandler } from "./tools/get-logs-around.js";
import { createRunScriptHandler } from "./tools/run-script.js";
import { initTracing, withTracing } from "./tracing.js";

const MAX_RESPONSE_BYTES = 1024 * 1024;

type Tool = {
  description: string;
  inputSchema: z.ZodObject;
  call: (args: unknown) => Promise<unknown>;
};

function safeSerialize(value: unknown): string {
  const text = JSON.stringify(value, null, 2);
  if (Buffer.byteLength(text, "utf-8") > MAX_RESPONSE_BYTES) {
    return JSON.stringify({
      error: "Response too large to serialize",
      hint: "Use a narrower time range or add filters.",
    });
  }
  return text;
}

function tool<S extends z.ZodObject>(
  description: string,
  inputSchema: S,
  handler: (input: z.infer<S>) => Promise<unknown>,
): Tool {
  return {
    description,
    inputSchema,
    call: async (args) => {
      const parsed = inputSchema.safeParse(args);
      if (!parsed.success) throw new Error(z.prettifyError(parsed.error));
      return handler(parsed.data);
    },
  };
}

function register(server: McpServer, name: string, { description, inputSchema, call }: Tool): void {
  server.registerTool(
    name,
    { description, inputSchema, annotations: { readOnlyHint: true, openWorldHint: true } },
    async (args) => ({ content: [{ type: "text", text: safeSerialize(await call(args)) }] }),
  );
}

export function createServer(config: ResolvedConfig): McpServer {
  const server = new McpServer({
    name: "openobserve-mcp",
    version: config.version,
  });

  const pool = new InstancePool(config.instances);
  const queryCache = new QueryCache<SearchLogsResult>(config.caching);
  const schemaCache = new QueryCache<GetStreamSchemaResult>({ ...config.caching, ttl: 600 });

  initTracing();

  const tools: Record<string, Tool> = {
    search_logs: tool(
      "Search log streams with SQL across one or more OpenObserve instances. " +
        "Automatically applies the most efficient query strategy based on time range: " +
        "raw fetch for ≤1 h, sampling for 1–6 h, hourly aggregation for 6 h–7 d, daily aggregation beyond 7 d. " +
        "SQL supports =, !=, >, <, >=, <=, IS NULL, IS NOT NULL, AND, OR, NOT, COUNT, SUM, AVG, MIN, MAX, GROUP BY, ORDER BY, histogram(_timestamp). " +
        "String values use single quotes; stream names use double quotes. " +
        "match_all('text') performs full-text search across indexed fields with wildcard support (*). " +
        "Do not add WHERE _timestamp filters — time range is handled by startTime and endTime parameters. " +
        'Examples: SELECT * FROM "mystream" WHERE match_all(\'error*\') | SELECT code, COUNT(*) FROM "mystream" GROUP BY code',
      SearchLogsInputSchema,
      createSearchLogsHandler(pool, queryCache),
    ),
    batch_query: tool(
      "Execute multiple SQL log queries in parallel across OpenObserve instances and return all results together. " +
        "Each query specifies its own instance, SQL, and time range. " +
        "Useful for comparing data across instances or fetching related signals in a single round trip.",
      BatchQueryInputSchema,
      createBatchQueryHandler(pool, config.batching),
    ),
    list_instances: tool(
      "List the configured OpenObserve instances available to this server. " +
        "Returns each instance's ID, name, URL, capabilities (logs, traces, metrics), and tags. " +
        "Optionally filter by one or more tags or by a specific capability.",
      ListInstancesInputSchema,
      createListInstancesHandler(pool),
    ),
    list_streams: tool(
      "List all log streams available on one or more OpenObserve instances. " +
        "Returns stream names, types, storage type, and document/storage statistics.",
      ListStreamsInputSchema,
      createListStreamsHandler(pool),
    ),
    get_stream_schema: tool(
      "Return the field names and data types for one or more log streams on an OpenObserve instance. " +
        "Accepts a single stream name or an array; schemas are fetched in parallel. " +
        "Results are cached for 10 minutes.",
      GetStreamSchemaInputSchema,
      createGetStreamSchemaHandler(pool, schemaCache),
    ),
    get_logs_around: tool(
      "Fetch log records immediately before and after a specific timestamp in a stream. " +
        "Returns up to size records centered on the anchor timestamp. " +
        "Useful for viewing the context surrounding a known event without writing a SQL query.",
      GetLogsAroundInputSchema,
      createGetLogsAroundHandler(pool),
    ),
  };

  const calls = Object.fromEntries(
    Object.entries(tools).map(([name, { call }]) => [name, withTracing(name, call)]),
  );

  for (const [name, entry] of Object.entries(tools)) {
    register(server, name, { ...entry, call: calls[name] });
  }

  if (config.codeMode.enabled) {
    register(
      server,
      "run_script",
      tool(
        "Run JavaScript in a sandbox to query OpenObserve and process results before they reach you; " +
          "prefer it over many tool calls or when only a summary of large results is needed. " +
          "The code is the body of an async function: `return` a JSON-serialisable value. " +
          "Every other tool is available as `await o2.<tool_name>(args)` with the same arguments and result, " +
          "e.g. `const { results } = await o2.batch_query({ queries: [...] })`. " +
          "Use o2.batch_query for raw rows; o2.search_logs samples or aggregates ranges over 1 h. " +
          "console.log output is returned in logs. No network, filesystem or timers. " +
          `Limits: ${config.codeMode.timeout / 1000} s, ${config.codeMode.maxCalls} o2 calls.`,
        RunScriptInputSchema,
        withTracing("run_script", createRunScriptHandler(calls, config.batching.maxConcurrent, config.codeMode)),
      ),
    );
  }

  return server;
}
