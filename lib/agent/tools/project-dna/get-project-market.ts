import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectMarketTool() {
  return tool({
    description:
      "Returns market_analysis, market_strength, and market_performance for a crypto project: market position, adoption metrics, TVL data, and performance signals. Use whenever market data or traction is relevant — analysis, comparison, investment research, content about a project's growth, or any question about how well a project is doing in the market. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const keys = ["market_analysis", "market_strength", "market_performance"];
      const { data: stored, latestJobStatus } = await readProjectSection(handle, keys);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "market_analysis");
      if (!fresh) return { success: false, error: `Could not curate market data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
