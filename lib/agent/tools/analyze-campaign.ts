/**
 * Tool: analyzeCampaignPerformance
 *
 * Fetches analytics for a specific quest/campaign — participants, completion
 * rates, reward distribution, and performance metrics.  Also lists the user's
 * campaigns when no specific quest is targeted.
 *
 * Backend endpoints:
 *   POST /campaign/get-campaigns         — list user's campaigns
 *   GET  /quests/{questId}/analytics     — quest performance metrics
 *   GET  /quests/{questId}/comprehensive — full quest data
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CampaignListItem {
  campaign_id: string;
  campaign_name: string;
  campaign_type: string;
  campaign_status: string;
  created_at: string;
  amount?: number | null;
  payment_token?: string | null;
}

interface QuestAnalytics {
  quest_id: string;
  quest_title?: string;
  total_participants?: number;
  total_completions?: number;
  total_claims?: number;
  completion_rate?: number;
  total_reward_distributed?: number;
  reward_token?: string;
  [key: string]: unknown; // Analytics shape varies
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createAnalyzeCampaignTool(authHeader: string | null) {
  return tool({
    description:
      "Analyze campaign or quest performance. With a quest ID, returns detailed analytics " +
      "(participants, completions, rewards distributed, completion rate). Without a quest ID, " +
      "lists the user's campaigns so they can pick one to analyze. " +
      "Use when the user asks 'how did my campaign do?', 'quest analytics', " +
      "'campaign performance', 'ROI on my quest', or wants to evaluate a specific campaign.",
    inputSchema: z.object({
      questId: z
        .string()
        .optional()
        .describe(
          "Specific quest/campaign ID to analyze. If omitted, lists the user's campaigns."
        ),
      campaignStatus: z
        .enum(["active", "completed", "draft", "paused", "all"])
        .default("all")
        .describe("Filter campaigns by status when listing (not used when questId is provided)."),
    }),
    execute: async ({ questId, campaignStatus }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      // If a specific quest is provided, fetch its analytics
      if (questId) {
        const [analyticsRes, detailsRes] = await Promise.all([
          fetchBackend<QuestAnalytics>({
            path: `/quests/${encodeURIComponent(questId)}/analytics`,
            authHeader,
          }),
          fetchBackend<Record<string, unknown>>({
            path: `/quests/${encodeURIComponent(questId)}/comprehensive`,
            authHeader,
          }),
        ]);

        if (!analyticsRes.ok) {
          return {
            success: false,
            error: `Failed to fetch quest analytics: ${analyticsRes.error}`,
          };
        }

        const analytics = analyticsRes.data;
        const details = detailsRes.ok ? detailsRes.data : null;

        // Calculate ROI metrics if we have reward and participant data
        const totalReward = analytics.total_reward_distributed ?? 0;
        const totalParticipants = analytics.total_participants ?? 0;
        const totalCompletions = analytics.total_completions ?? 0;

        return {
          success: true,
          type: "quest_analytics",
          questId,
          title: analytics.quest_title ?? details?.title ?? questId,
          metrics: {
            participants: fmt(totalParticipants),
            completions: fmt(totalCompletions),
            claims: fmt(analytics.total_claims),
            completionRate: analytics.completion_rate != null
              ? `${round(analytics.completion_rate * 100)}%`
              : totalParticipants > 0
                ? `${round((totalCompletions / totalParticipants) * 100)}%`
                : "N/A",
            totalRewardDistributed: totalReward > 0
              ? `${fmt(totalReward)} ${analytics.reward_token ?? ""}`
              : "N/A",
            costPerParticipant:
              totalReward > 0 && totalParticipants > 0
                ? `${round(totalReward / totalParticipants)} ${analytics.reward_token ?? ""}`
                : "N/A",
            costPerCompletion:
              totalReward > 0 && totalCompletions > 0
                ? `${round(totalReward / totalCompletions)} ${analytics.reward_token ?? ""}`
                : "N/A",
          },
          // Pass through any additional analytics fields
          rawAnalytics: analytics,
        };
      }

      // No specific quest — list the user's campaigns
      const listRes = await fetchBackend<CampaignListItem[] | { campaigns: CampaignListItem[] }>({
        path: "/campaign/get-campaigns",
        authHeader,
        method: "POST",
        body: {
          ...(campaignStatus !== "all" ? { campaign_status: campaignStatus } : {}),
        },
      });

      if (!listRes.ok) {
        return {
          success: false,
          error: `Failed to list campaigns: ${listRes.error}`,
        };
      }

      const raw = listRes.data;
      const campaigns: CampaignListItem[] = Array.isArray(raw)
        ? raw
        : (raw as { campaigns: CampaignListItem[] })?.campaigns ?? [];

      if (campaigns.length === 0) {
        return {
          success: true,
          type: "campaign_list",
          message: "No campaigns found. The user hasn't created any campaigns yet.",
          campaigns: [],
        };
      }

      return {
        success: true,
        type: "campaign_list",
        totalCampaigns: campaigns.length,
        campaigns: campaigns.slice(0, 10).map((c) => ({
          id: c.campaign_id,
          name: c.campaign_name,
          type: c.campaign_type,
          status: c.campaign_status,
          budget: c.amount != null ? `${c.amount} ${c.payment_token ?? ""}` : null,
          createdAt: c.created_at,
        })),
        hint: "Ask the user which campaign they want to analyze in detail, then call this tool again with the questId.",
      };
    },
  });
}
