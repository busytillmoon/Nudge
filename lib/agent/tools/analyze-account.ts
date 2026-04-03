/**
 * Tool: analyzeMyAccount
 *
 * The "mirror" tool — gives the user a full health-check of their account.
 * Pulls engagement metrics (follower growth, smart followers, engagement score)
 * and recent quest/campaign dates to paint a complete picture.
 *
 * Backend endpoints:
 *   GET /dataroom/engagement/metrics?handle=...
 *   GET /user-info  (for curated_data context — already in system prompt)
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Types for the backend response
// ---------------------------------------------------------------------------

interface AccountMetric {
  collection_timestamp: string;
  followers_count: number | null;
  followings_count: number | null;
  smart_followers_count: number | null;
  engagement_score: number | null;
  collected_via: string;
}

interface QuestDate {
  quest_id: string;
  quest_title: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
  status: string | null;
}

interface MetricsPayload {
  handle: string;
  account_metrics: AccountMetric[];
  quest_dates: QuestDate[];
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createAnalyzeAccountTool(authHeader: string | null) {
  return tool({
    description:
      "Get a health-check of an account's engagement metrics — followers, smart followers, " +
      "engagement score, follower growth trend, and recent campaign activity. " +
      "Use when the user asks 'how is my account doing?', 'what are my stats?', " +
      "'show me my engagement', or wants to understand their current standing. " +
      "Can also analyze a specific handle (e.g. a competitor or brand).",
    inputSchema: z.object({
      handle: z
        .string()
        .optional()
        .describe(
          "X/Twitter handle to analyze (without @). Omit to use the authenticated user's own account."
        ),
      reason: z
        .string()
        .optional()
        .describe("Why this analysis was requested — helps contextualise the response."),
    }),
    execute: async ({ handle, reason }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      const res = await fetchBackend<MetricsPayload>({
        path: "/dataroom/engagement/metrics",
        authHeader,
        params: handle ? { handle } : undefined,
      });

      if (!res.ok) {
        return {
          success: false,
          error: `Failed to fetch engagement metrics: ${res.error}`,
        };
      }

      const { data } = res;
      const metrics = data.account_metrics ?? [];
      const quests = data.quest_dates ?? [];

      // Latest snapshot
      const latest = metrics[0];
      // Oldest snapshot for trend calculation
      const oldest = metrics.length > 1 ? metrics[metrics.length - 1] : null;

      // Compute growth if we have history
      let followerGrowth: string | null = null;
      if (latest && oldest && latest.followers_count != null && oldest.followers_count != null) {
        const diff = latest.followers_count - oldest.followers_count;
        const pctChange =
          oldest.followers_count > 0
            ? round((diff / oldest.followers_count) * 100)
            : 0;
        followerGrowth = `${diff >= 0 ? "+" : ""}${fmt(diff)} (${pctChange >= 0 ? "+" : ""}${pctChange}%) over ${metrics.length} data points`;
      }

      // Recent campaigns
      const recentCampaigns = quests.slice(0, 5).map((q) => ({
        title: q.quest_title,
        status: q.status,
        startDate: q.start_date,
        endDate: q.end_date,
      }));

      return {
        success: true,
        handle: data.handle,
        ...(reason ? { reason } : {}),
        snapshot: latest
          ? {
              followers: fmt(latest.followers_count),
              following: fmt(latest.followings_count),
              smartFollowers: fmt(latest.smart_followers_count),
              engagementScore: latest.engagement_score != null
                ? round(latest.engagement_score)
                : "N/A",
              smartFollowerRatio:
                latest.followers_count && latest.smart_followers_count
                  ? `${round((latest.smart_followers_count / latest.followers_count) * 100)}%`
                  : "N/A",
              collectedAt: latest.collection_timestamp,
            }
          : null,
        trend: {
          dataPoints: metrics.length,
          followerGrowth,
        },
        recentCampaigns: recentCampaigns.length > 0 ? recentCampaigns : null,
        dataPointCount: metrics.length,
      };
    },
  });
}
