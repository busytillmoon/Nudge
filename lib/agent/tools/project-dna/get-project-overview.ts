import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectOverviewTool() {
  return tool({
    description:
      "Returns a crypto project's one_line_description, narratives (themes/categories it belongs to), and executive_summary. Use whenever you need to understand what a project does, explain it to the user, write about it, compare it to another project, or research its positioning — even if the user didn't explicitly ask for an 'overview'. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const keys = ["one_line_description", "narratives", "executive_summary"];
      const { data: stored, latestJobStatus } = await readProjectSection(handle, keys);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "one_line_description");
      if (!fresh) return { success: false, error: `Could not curate overview data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
