/**
 * Tool: analyzeMyPosts
 *
 * Fetches the user's recent tweets with engagement data (views, likes,
 * replies, retweets) and identifies top performers, patterns, and
 * campaign-boosted posts.
 *
 * Backend endpoint:
 *   GET /dataroom/engagement/my-posts?handle=...
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface TweetData {
  tweet_id: string;
  tweet_text: string;
  tweet_create_time: string;
  view_count: number | null;
  like_count: number | null;
  reply_count: number | null;
  retweet_count: number | null;
  quote_count: number | null;
  bookmark_count: number | null;
  campaign_boosted: boolean;
  campaign_name?: string | null;
}

interface MyPostsPayload {
  handle: string;
  tweets: TweetData[];
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createAnalyzePostsTool(authHeader: string | null) {
  return tool({
    description:
      "Analyze recent posts/tweets for an account — shows engagement per tweet (views, likes, " +
      "replies, retweets), identifies top-performing content, calculates average engagement, " +
      "and flags campaign-boosted posts. Use when the user asks 'which of my tweets performed " +
      "best?', 'what content works for me?', 'analyze my posts', or wants content performance data.",
    inputSchema: z.object({
      handle: z
        .string()
        .optional()
        .describe(
          "X/Twitter handle to analyze (without @). Omit for the authenticated user."
        ),
    }),
    execute: async ({ handle }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      const res = await fetchBackend<MyPostsPayload>({
        path: "/dataroom/engagement/my-posts",
        authHeader,
        params: handle ? { handle } : undefined,
      });

      if (!res.ok) {
        return {
          success: false,
          error: `Failed to fetch posts: ${res.error}`,
        };
      }

      const tweets = res.data?.tweets ?? [];

      if (tweets.length === 0) {
        return {
          success: true,
          handle: res.data?.handle ?? handle ?? "unknown",
          message: "No recent posts found for this account.",
          posts: [],
          summary: null,
        };
      }

      // Compute averages
      const withViews = tweets.filter((t) => t.view_count != null && t.view_count > 0);
      const avgViews =
        withViews.length > 0
          ? round(withViews.reduce((s, t) => s + (t.view_count ?? 0), 0) / withViews.length)
          : 0;
      const avgLikes =
        tweets.length > 0
          ? round(tweets.reduce((s, t) => s + (t.like_count ?? 0), 0) / tweets.length)
          : 0;
      const avgReplies =
        tweets.length > 0
          ? round(tweets.reduce((s, t) => s + (t.reply_count ?? 0), 0) / tweets.length)
          : 0;

      // Top 5 by views
      const sorted = [...tweets]
        .filter((t) => t.view_count != null)
        .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0));

      const topPosts = sorted.slice(0, 5).map((t) => ({
        text: t.tweet_text?.slice(0, 200) + (t.tweet_text?.length > 200 ? "..." : ""),
        views: fmt(t.view_count),
        likes: fmt(t.like_count),
        replies: fmt(t.reply_count),
        retweets: fmt(t.retweet_count),
        date: t.tweet_create_time,
        campaignBoosted: t.campaign_boosted || false,
        campaignName: t.campaign_name ?? null,
      }));

      // Campaign-boosted vs organic comparison
      const boosted = tweets.filter((t) => t.campaign_boosted);
      const organic = tweets.filter((t) => !t.campaign_boosted);

      let campaignImpact: Record<string, unknown> | null = null;
      if (boosted.length > 0 && organic.length > 0) {
        const avgBoostedViews = round(
          boosted.reduce((s, t) => s + (t.view_count ?? 0), 0) / boosted.length
        );
        const avgOrganicViews = round(
          organic.reduce((s, t) => s + (t.view_count ?? 0), 0) / organic.length
        );
        campaignImpact = {
          boostedPosts: boosted.length,
          organicPosts: organic.length,
          avgBoostedViews: fmt(avgBoostedViews),
          avgOrganicViews: fmt(avgOrganicViews),
          boostMultiplier:
            avgOrganicViews > 0
              ? `${round(avgBoostedViews / avgOrganicViews)}x`
              : "N/A",
        };
      }

      return {
        success: true,
        handle: res.data?.handle ?? handle ?? "unknown",
        summary: {
          totalPosts: tweets.length,
          avgViews: fmt(avgViews),
          avgLikes: fmt(avgLikes),
          avgReplies: fmt(avgReplies),
          dateRange: {
            newest: tweets[0]?.tweet_create_time,
            oldest: tweets[tweets.length - 1]?.tweet_create_time,
          },
        },
        topPosts,
        campaignImpact,
      };
    },
  });
}
