#!/usr/bin/env node

import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { loadConfig, loadConfigFromString } from "./config/loader.js";
import { createServer } from "./server.js";
import { initTracing, shutdownTracing } from "./tracing.js";
import { PROGRAM_NAME } from "$constants";

function getConfigPath(): string {
  const args = process.argv.slice(2);
  const configIdx = args.indexOf("--config");
  if (configIdx !== -1 && args[configIdx + 1]) {
    return args[configIdx + 1];
  }
  return process.env.O2_MCP_CONFIG_PATH ?? "./config/openobserve.config.json";
}

async function main(): Promise<void> {
  const inlineConfig = process.env.O2_MCP_CONFIG;
  
  const { config, warnings } = inlineConfig
    ? loadConfigFromString(inlineConfig)
    : loadConfig(getConfigPath());
  
  if (warnings.length > 0) {
    for (const warning of warnings) {
      console.warn(`[${PROGRAM_NAME}] ${warning}`);
    }
  }
  
  initTracing();
  serveStdio(() => createServer(config), {
    onerror: (err) => console.error(`[${PROGRAM_NAME}]`, err),
  });
}

main().catch((err) => {
  console.error(`[${PROGRAM_NAME}] Fatal error:`, err);
  process.exit(1);
});

const shutdown = async (): Promise<void> => {
  await shutdownTracing();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.stdin.on("end", shutdown);
