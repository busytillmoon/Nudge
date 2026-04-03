import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectTechnologyTool() {
  return tool({
    description:
      "Returns core_technology for a crypto project: architecture, product features, technical stack, and ecosystem integrations. Use whenever technical depth is needed — comparing protocols, writing technical content, explaining how something works, researching what a project actually builds, or any question about product/tech. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const { data: stored, latestJobStatus } = await readProjectSection(handle, ["core_technology"]);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "core_technology");
      if (!fresh) return { success: false, error: `Could not curate technology data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
