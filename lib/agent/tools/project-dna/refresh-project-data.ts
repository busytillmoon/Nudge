import { tool } from "ai";
import { z } from "zod";
import { queueFullRefresh } from "./_utils";

export function createRefreshProjectDataTool() {
  return tool({
    description:
      "Triggers a full background re-curation of all 14 intelligence sections for a crypto project (runs async, takes ~2 min). Does not return new data immediately — informs the user the refresh is queued. Use when the user explicitly wants fresher data, or when stored data appears stale. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      try {
        queueFullRefresh(handle);
        return {
          success: true,
          message: `Full refresh queued for @${handle}. Updated data will be available in approximately 2 minutes.`,
        };
      } catch {
        return {
          success: false,
          error: `Could not queue refresh for @${handle}. Please try again.`,
        };
      }
    },
  });
}
