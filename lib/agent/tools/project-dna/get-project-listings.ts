import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectListingsTool() {
  return tool({
    description:
      "Returns listings_info for a crypto project: which CEX/DEX exchanges the token is listed on, trading pairs, and listing history. Use whenever exchange presence or liquidity matters — comparing token accessibility, writing about where to buy, researching a project's market reach, or evaluating trading options. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const { data: stored, latestJobStatus } = await readProjectSection(handle, ["listings_info"]);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "listings_info");
      if (!fresh) return { success: false, error: `Could not curate listings data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
