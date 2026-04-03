import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectCredibilityTool() {
  return tool({
    description:
      "Returns credibility_assessment for a crypto project: legitimacy signals, trust indicators, red flags, community reputation, and an overall credibility score. Use for due diligence, vetting unfamiliar projects, evaluating potential partnership candidates, or any question about whether a project is legit, trustworthy, or worth engaging with. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const { data: stored, latestJobStatus } = await readProjectSection(handle, ["credibility_assessment"]);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "credibility_assessment");
      if (!fresh) return { success: false, error: `Could not curate credibility data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
