import {
  newQuickJSWASMModule,
  newVariant,
  RELEASE_SYNC,
  shouldInterruptAfterDeadline,
} from "quickjs-emscripten";
import type { z } from "zod";
import type { CodeModeConfig, RunScriptResult, ToolCall } from "$types";
import { RunScriptInputSchema } from "$schema";
import {
  QUICKJS_INITIAL_PAGES,
  SCRIPT_MAX_LOG_LINES,
  SCRIPT_MAX_STACK_BYTES,
  SCRIPT_PRELUDE,
  WASM_PAGE_BYTES,
} from "$constants";
import { makeSemaphore } from "./batch-query.js";

function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Script exceeded ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createRunScriptHandler(tools: Record<string, ToolCall>, maxConcurrent: number, config: CodeModeConfig) {
  const acquire = makeSemaphore(maxConcurrent);

  return async (input: z.infer<typeof RunScriptInputSchema>): Promise<RunScriptResult> => {
    const wasmMemory = new WebAssembly.Memory({
      initial: QUICKJS_INITIAL_PAGES,
      maximum: Math.floor(config.memoryLimit / WASM_PAGE_BYTES),
    });
    const quickjs = await newQuickJSWASMModule(newVariant(RELEASE_SYNC, { wasmMemory }));
    const runtime = quickjs.newRuntime();
    runtime.setMemoryLimit(config.memoryLimit);
    runtime.setMaxStackSize(SCRIPT_MAX_STACK_BYTES);
    runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + config.timeout));
    const vm = runtime.newContext();

    const logs: string[] = [];
    let calls = 0;
    let ended = false;

    const log = vm.newFunction("__log", (line) => {
      if (logs.length < SCRIPT_MAX_LOG_LINES) logs.push(vm.getString(line));
    });
    const call = vm.newFunction("__call", (nameHandle, argsHandle) => {
      const name = vm.getString(nameHandle);
      const args: unknown = JSON.parse(vm.getString(argsHandle));
      const tool = Object.hasOwn(tools, name) ? tools[name] : undefined;
      const deferred = vm.newPromise();

      const outcome =
        ++calls > config.maxCalls
          ? Promise.reject(new Error(`Script exceeded ${config.maxCalls} o2 calls`))
          : tool
            ? acquire(() => (ended ? Promise.reject(new Error("Script ended")) : tool(args)))
            : Promise.reject(new Error(`Unknown tool "${name}"`));

      outcome.then(
        (value) => {
          if (ended) return;
          deferred.resolve(vm.newString(JSON.stringify(value ?? null)));
          runtime.executePendingJobs();
        },
        (err: unknown) => {
          if (ended) return;
          deferred.reject(vm.newError(err instanceof Error ? err.message : String(err)));
          runtime.executePendingJobs();
        },
      );
      return deferred.handle;
    });
    vm.setProp(vm.global, "__log", log);
    vm.setProp(vm.global, "__call", call);

    try {
      vm.unwrapResult(vm.evalCode(SCRIPT_PRELUDE, "prelude.js"));
      const script = `(async () => {\n${input.code}\n})().then((value) => JSON.stringify(value) ?? "null")`;
      const settled = vm.resolvePromise(vm.unwrapResult(vm.evalCode(script, "script.js")));
      runtime.executePendingJobs();

      const json = vm.getString(vm.unwrapResult(await withDeadline(settled, config.timeout)));
      const result: unknown = JSON.parse(json);
      return { success: true, result, logs };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : JSON.stringify(err), logs };
    } finally {
      ended = true;
    }
  };
}
