import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectTokenTool() {
  return tool({
    description:
      "Returns full tokenomics for a crypto project: token_name, token_symbol, token_type, token_utility, token_distribution model, and token_metrics. Use whenever token economics are relevant — investment research, tokenomics comparisons, writing about a project's token, onboarding content, answering what a token does, or any question about supply/distribution/utility. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const keys = [
        "token_name",
        "token_symbol",
        "token_type",
        "token_utility",
        "token_distribution",
        "token_metrics",
      ];
      const { data: stored, latestJobStatus } = await readProjectSection(handle, keys);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "token_name");
      if (!fresh) return { success: false, error: `Could not curate token data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
