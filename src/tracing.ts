import { LangfuseSpanProcessor } from "@langfuse/otel";
import { startActiveObservation } from "@langfuse/tracing";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";

let provider: NodeTracerProvider | undefined;

export function initTracing(): void {
  if (process.env.LANGFUSE_O2_ENABLED !== "true") return;

  const publicKey = process.env.LANGFUSE_O2_PUBLIC_KEY;
  const secretKey = process.env.LANGFUSE_O2_SECRET_KEY;
  if (!publicKey || !secretKey) {
    console.warn(
      "[openobserve-mcp] Langfuse tracing enabled but missing keys. " +
        "Set LANGFUSE_O2_PUBLIC_KEY and LANGFUSE_O2_SECRET_KEY env vars.",
    );
    return;
  }

  provider = new NodeTracerProvider({
    spanProcessors: [
      new LangfuseSpanProcessor({
        publicKey,
        secretKey,
        baseUrl: process.env.LANGFUSE_O2_BASE_URL ?? "https://cloud.langfuse.com",
      }),
    ],
  });
  provider.register();
}

export async function shutdownTracing(): Promise<void> {
  await provider?.shutdown();
  provider = undefined;
}

export function withTracing<TArgs, TResult>(
  toolName: string,
  handler: (args: TArgs) => Promise<TResult>,
): (args: TArgs) => Promise<TResult> {
  return async (args) => {
    if (!provider) return handler(args);

    return startActiveObservation(
      `mcp_tool:${toolName}`,
      async (tool) => {
        tool.update({ input: args });
        const output = await handler(args);
        tool.update({ output });
        return output;
      },
      { asType: "tool" },
    );
  };
}
