/**
 * Tool: analyzeFollowerQuality
 *
 * Fetches the follower quality breakdown for an account — quality tiers,
 * tag/persona distribution, and summary statistics.
 *
 * Backend endpoints:
 *   GET /user/analytics/followers/{handle}/summary
 *   GET /user/analytics/followers/{handle}/tag-segments
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createAnalyzeFollowersTool(authHeader: string | null) {
  return tool({
    description:
      "Analyze the quality of an account's followers — breaks down followers by quality tier, " +
      "persona tags (VC, founder, trader, developer, etc.), and provides a quality summary. " +
      "Use when the user asks 'are my followers real?', 'follower quality', " +
      "'what kind of people follow me?', 'who are my followers?', or wants to " +
      "understand the composition of their (or a competitor's) audience.",
    inputSchema: z.object({
      handle: z
        .string()
        .describe(
          "X/Twitter handle to analyze (without @). Required — specify the user's handle or a competitor."
        ),
    }),
    execute: async ({ handle }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      const cleanHandle = handle.replace(/^@/, "").toLowerCase();

      // Fetch both endpoints in parallel
      const [summaryRes, segmentsRes] = await Promise.all([
        fetchBackend<Record<string, unknown>>({
          path: `/user/analytics/followers/${encodeURIComponent(cleanHandle)}/summary`,
          authHeader,
        }),
        fetchBackend<Record<string, unknown>>({
          path: `/user/analytics/followers/${encodeURIComponent(cleanHandle)}/tag-segments`,
          authHeader,
        }),
      ]);

      // At least summary should work
      if (!summaryRes.ok && !segmentsRes.ok) {
        return {
          success: false,
          error:
            `Failed to fetch follower analysis for @${cleanHandle}. ` +
            `This handle may not have been analyzed yet — suggest running an analysis first. ` +
            `(Summary: ${summaryRes.ok ? "ok" : summaryRes.error}, Segments: ${segmentsRes.ok ? "ok" : segmentsRes.error})`,
        };
      }

      const summary = summaryRes.ok ? summaryRes.data : {};
      const segments = segmentsRes.ok ? segmentsRes.data : {};

      return {
        success: true,
        handle: cleanHandle,
        summary,
        tagSegments: segments,
        hint: "Present the follower quality data conversationally — highlight notable patterns, " +
              "compare quality ratios to benchmarks if available, and suggest actions " +
              "(e.g. 'Your smart follower ratio is low — consider running a quality-focused quest').",
      };
    },
  });
}
