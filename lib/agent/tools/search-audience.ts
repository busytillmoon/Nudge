import { tool } from "ai";
import { z } from "zod";
import {
  buildAudienceHref,
  fetchAudiencePreview,
} from "@/features/agent/saved-list-pipeline";

export function createSearchAudienceTool(authHeader: string | null) {
  return tool({
    description:
      "View a user's saved list (audience). Use when the user asks to show, open, or view a specific saved list or audience by name. Just navigates to it - no filters needed.",
    inputSchema: z.object({
      audience_short_id: z
        .string()
        .optional()
        .describe("The short_id of the audience to view"),
      audienceShortId: z
        .string()
        .optional()
        .describe("Alias for audience_short_id"),
      short_id: z
        .string()
        .optional()
        .describe("Alias for audience_short_id used in some model outputs"),
      audience_name: z
        .string()
        .optional()
        .describe("Human-readable name of the audience"),
      audienceName: z
        .string()
        .optional()
        .describe("Alias for audience_name"),
      summary: z.string().optional().describe("Short summary of the action"),
      assumptions: z.array(z.string()).default([]),
    }),
    execute: async ({
      audience_short_id,
      audienceShortId,
      short_id,
      audience_name,
      audienceName,
      summary,
      assumptions,
    }) => {
      const resolvedAudienceShortId =
        audience_short_id?.trim() ||
        audienceShortId?.trim() ||
        short_id?.trim() ||
        "";
      const resolvedAudienceName =
        audience_name?.trim() || audienceName?.trim() || undefined;
      const resolvedSummary =
        summary?.trim() ||
        `Open saved list ${resolvedAudienceName || resolvedAudienceShortId}`;

      if (!resolvedAudienceShortId) {
        return {
          success: false,
          error: "Couldn't determine which saved list to open.",
          search: null,
        };
      }

      try {
        const preview = await fetchAudiencePreview(
          resolvedAudienceShortId,
          authHeader
        );

        return {
          success: true,
          search: {
            source: "audience" as const,
            audienceShortId: resolvedAudienceShortId,
            sourceName: resolvedAudienceName || resolvedAudienceShortId,
            sourceId: resolvedAudienceShortId,
            summary: resolvedSummary,
            assumptions,
            href: buildAudienceHref(resolvedAudienceShortId),
            filterLabels: [],
            preview,
          },
        };
      } catch (error) {
        console.error("searchAudience tool error:", error);
        return {
          success: false,
          error: "Something went wrong while loading the audience. Please try again.",
          search: null,
        };
      }
    },
  });
}
