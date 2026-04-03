import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectPartnershipsTool() {
  return tool({
    description:
      "Returns partnership_focus and strategic_partnerships for a crypto project: integrations, ecosystem collaborators, and strategic alliances. Use for ecosystem mapping, outreach targeting, researching who a project works with, writing partnership announcements, understanding a project's network, or finding collaboration opportunities. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const keys = ["partnership_focus", "strategic_partnerships"];
      const { data: stored, latestJobStatus } = await readProjectSection(handle, keys);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "partnership_focus");
      if (!fresh) return { success: false, error: `Could not curate partnership data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
