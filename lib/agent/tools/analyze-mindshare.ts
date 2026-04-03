/**
 * Tool: analyzeMindshare
 *
 * Fetches mindshare data — who is buzzing about a project, trend direction,
 * and how a specific author's share compares to the project's total buzz.
 *
 * Backend endpoints:
 *   GET /mindshare?period=...&project_name=...&author_handle=...
 *   GET /mindshare/history/{project_name}/{author_handle}?period=...
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MindshareEntry {
  project_name: string;
  author_handle: string;
  author_buzz: number;
  project_buzz: number;
  mindshare_percent: number;
  period: string;
  created_at: string | null;
  tweet_count: number;
  current_rank: number;
  previous_rank: number;
  user_info?: {
    name: string | null;
    handle: string | null;
    followers_count: number;
    smart_followers_count: number;
    engagement_score: number;
  } | null;
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createAnalyzeMindshareTool(authHeader: string | null) {
  return tool({
    description:
      "Analyze mindshare/buzz for a project or author — shows who is talking about a project, " +
      "their share of voice, ranking changes, and tweet activity. " +
      "Use when the user asks 'what is my mindshare?', 'who is talking about us?', " +
      "'how is our buzz?', 'mindshare for [project]', or wants to understand their " +
      "share of voice in a specific project/narrative.",
    inputSchema: z.object({
      projectName: z
        .string()
        .describe(
          "Project or token name to analyze mindshare for (e.g. 'solana', 'ethereum', 'dopamyn')."
        ),
      authorHandle: z
        .string()
        .optional()
        .describe(
          "Specific author handle to focus on (without @). If provided, returns that author's mindshare within the project."
        ),
      period: z
        .enum(["1d", "7d", "30d"])
        .default("7d")
        .describe("Time period — 1d, 7d, or 30d."),
    }),
    execute: async ({ projectName, authorHandle, period }) => {
      // If a specific author is requested, get their history
      if (authorHandle) {
        const histRes = await fetchBackend<MindshareEntry[]>({
          path: `/mindshare/history/${encodeURIComponent(projectName)}/${encodeURIComponent(authorHandle)}`,
          authHeader,
          params: { period },
        });

        if (!histRes.ok) {
          return {
            success: false,
            error: `Failed to fetch mindshare history: ${histRes.error}`,
          };
        }

        const entries = histRes.data ?? [];
        const latest = entries[0];

        return {
          success: true,
          type: "author_mindshare",
          project: projectName,
          author: authorHandle,
          period,
          latest: latest
            ? {
                mindsharePercent: `${round(latest.mindshare_percent)}%`,
                authorBuzz: round(latest.author_buzz),
                projectBuzz: round(latest.project_buzz),
                tweetCount: latest.tweet_count,
                rank: latest.current_rank,
                previousRank: latest.previous_rank,
                rankChange:
                  latest.previous_rank > 0
                    ? latest.previous_rank - latest.current_rank
                    : null,
                date: latest.created_at,
              }
            : null,
          historyPoints: entries.length,
          trend:
            entries.length >= 2
              ? {
                  oldestMindshare: `${round(entries[entries.length - 1].mindshare_percent)}%`,
                  latestMindshare: `${round(entries[0].mindshare_percent)}%`,
                  direction:
                    entries[0].mindshare_percent >
                    entries[entries.length - 1].mindshare_percent
                      ? "rising"
                      : entries[0].mindshare_percent <
                          entries[entries.length - 1].mindshare_percent
                        ? "declining"
                        : "stable",
                }
              : null,
        };
      }

      // Otherwise, get the project-wide leaderboard
      const res = await fetchBackend<MindshareEntry[]>({
        path: "/mindshare",
        authHeader,
        params: {
          project_name: projectName,
          period,
          limit: 20,
        },
      });

      if (!res.ok) {
        return {
          success: false,
          error: `Failed to fetch mindshare data: ${res.error}`,
        };
      }

      const entries = res.data ?? [];

      const leaderboard = entries.slice(0, 15).map((e) => ({
        handle: e.author_handle,
        name: e.user_info?.name ?? null,
        mindsharePercent: `${round(e.mindshare_percent)}%`,
        buzz: round(e.author_buzz),
        tweetCount: e.tweet_count,
        rank: e.current_rank,
        previousRank: e.previous_rank,
        rankChange:
          e.previous_rank > 0 ? e.previous_rank - e.current_rank : null,
        followers: e.user_info ? fmt(e.user_info.followers_count) : null,
      }));

      const totalBuzz = entries.length > 0 ? entries[0].project_buzz : 0;

      return {
        success: true,
        type: "project_leaderboard",
        project: projectName,
        period,
        totalProjectBuzz: round(totalBuzz),
        topVoices: leaderboard,
        totalAuthors: entries.length,
      };
    },
  });
}
