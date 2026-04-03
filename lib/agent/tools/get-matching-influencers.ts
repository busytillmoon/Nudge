/**
 * Tool: getMatchingInfluencers
 *
 * Fetches top influencer matches for a project — ranked by synergy rating,
 * filtered by quality tier and minimum credibility score.
 *
 * Backend endpoint:
 *   GET /matchmaking/top-matches/{project_id}
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MatchEntry {
  handle: string;
  name: string | null;
  profile_image_url: string | null;
  synergy_rating: number;
  cred_score: number;
  followers_count: number;
  smart_followers_count: number;
  engagement_score: number;
  tier: string | null;
  tags: string[];
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createGetMatchingInfluencersTool(authHeader: string | null) {
  return tool({
    description:
      "Find top influencer/KOL matches for a project — ranked by synergy rating, " +
      "showing credibility score, follower quality, and engagement. " +
      "Use when the user asks 'who should I work with?', 'find KOLs for my project', " +
      "'influencer recommendations', 'who are good matches?', or wants to discover " +
      "influencers aligned with their project.",
    inputSchema: z.object({
      projectId: z
        .string()
        .describe(
          "Project ID or handle to find matches for. Use the user's project handle if available."
        ),
      minCredScore: z
        .number()
        .optional()
        .describe("Minimum credibility/quality score (0-100). Higher = stricter."),
      tierFilter: z
        .string()
        .optional()
        .describe("Filter by tier (e.g. 'gold', 'silver', 'bronze')."),
      limit: z
        .number()
        .default(10)
        .describe("Number of matches to return (max 20)."),
    }),
    execute: async ({ projectId, minCredScore, tierFilter, limit }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      const res = await fetchBackend<MatchEntry[] | { matches: MatchEntry[] }>({
        path: `/matchmaking/top-matches/${encodeURIComponent(projectId)}`,
        authHeader,
        params: {
          page: 1,
          page_size: Math.min(limit, 20),
          ...(minCredScore != null ? { min_cred_score: minCredScore } : {}),
          ...(tierFilter ? { tier_filter: tierFilter } : {}),
        },
      });

      if (!res.ok) {
        return {
          success: false,
          error: `Failed to fetch influencer matches: ${res.error}`,
        };
      }

      const raw = res.data;
      const matches: MatchEntry[] = Array.isArray(raw)
        ? raw
        : (raw as { matches: MatchEntry[] })?.matches ?? [];

      if (matches.length === 0) {
        return {
          success: true,
          message:
            "No influencer matches found for this project. " +
            "The project may not have matchmaking data yet, or the filters may be too strict.",
          matches: [],
        };
      }

      return {
        success: true,
        projectId,
        totalMatches: matches.length,
        matches: matches.map((m) => ({
          handle: m.handle,
          name: m.name,
          synergyRating: `${round(m.synergy_rating)}%`,
          credScore: round(m.cred_score),
          followers: fmt(m.followers_count),
          smartFollowers: fmt(m.smart_followers_count),
          engagementScore: round(m.engagement_score),
          tier: m.tier,
          tags: m.tags?.slice(0, 5) ?? [],
        })),
      };
    },
  });
}
