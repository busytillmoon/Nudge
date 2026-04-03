import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectTeamTool() {
  return tool({
    description:
      "Returns team_and_leadership for a crypto project: founders, key team members, roles, advisors, and org structure. Use whenever team background is relevant — due diligence, credibility checks, writing bio content, finding who's behind a project, or answering who built or runs it. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const { data: stored, latestJobStatus } = await readProjectSection(handle, ["team_and_leadership"]);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "team_and_leadership");
      if (!fresh) return { success: false, error: `Could not curate team data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
