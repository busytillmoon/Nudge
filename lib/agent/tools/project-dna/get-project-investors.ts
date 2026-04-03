import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectInvestorsTool() {
  return tool({
    description:
      "Returns investors (known backers, VCs, angels) and events_participation (conferences, community events) for a crypto project. Use whenever backing and network matter — credibility checks, finding who invested in a project, writing about the ecosystem, identifying high-signal investor overlap, or evaluating a project's community presence. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const keys = ["events_participation", "investors"];
      const { data: stored, latestJobStatus } = await readProjectSection(handle, keys);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "investors");
      if (!fresh) return { success: false, error: `Could not curate investor data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
