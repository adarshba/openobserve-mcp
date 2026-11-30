import type { z } from "zod";
import type { InstancePool } from "../client/pool.js";
import type { O2Instance } from "../client/instance.js";
import { ListInstancesInputSchema } from "$schema";

function toMetadata(inst: O2Instance) {
  return {
    id: inst.id,
    name: inst.name,
    url: inst.url,
    capabilities: inst.capabilities,
    tags: inst.tags,
  };
}

export function createListInstancesHandler(pool: InstancePool) {
  return async (input: z.infer<typeof ListInstancesInputSchema>) => {
    let instances =
      input.tags && input.tags.length > 0
        ? pool.getByTags(input.tags)
        : pool.getAll();

    if (input.capability) {
      instances = instances.filter((inst) =>
        inst.capabilities.includes(input.capability!),
      );
    }

    return { instances: instances.map(toMetadata) };
  };
}
