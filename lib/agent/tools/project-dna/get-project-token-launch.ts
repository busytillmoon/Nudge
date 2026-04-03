import { tool } from "ai";
import { z } from "zod";
import { readProjectSection, curateSection, queueFullRefresh, shouldQueueRefresh } from "./_utils";

export function createGetProjectTokenLaunchTool() {
  return tool({
    description:
      "Returns token_launch_readiness for a crypto project: TGE/airdrop status, launch timeline signals, community readiness indicators, and launch strategy patterns. Use for launch research, identifying pre-launch projects, writing about upcoming TGEs, evaluating whether a project is close to launching, or any question about airdrop or token generation events. Input: Twitter/X handle (without @).",
    inputSchema: z.object({
      handle: z
        .string()
        .describe("Twitter/X handle of the project without @. Example: 'uniswap'"),
    }),
    execute: async ({ handle }) => {
      const { data: stored, latestJobStatus } = await readProjectSection(handle, ["token_launch_readiness"]);
      if (stored) {
        return {
          success: true,
          data: stored,
          hint: `Data from ${stored.last_updated ? new Date(stored.last_updated as string).toLocaleDateString() : "unknown date"}.`,
        };
      }
      const fresh = await curateSection(handle, "token_launch_readiness");
      if (!fresh) return { success: false, error: `Could not curate token launch data for @${handle}.` };
      if (shouldQueueRefresh(latestJobStatus)) queueFullRefresh(handle);
      return {
        success: true,
        data: fresh,
        hint: `Freshly curated for @${handle}.`,
      };
    },
  });
}
