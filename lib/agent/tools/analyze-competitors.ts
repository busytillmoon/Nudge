/**
 * Tool: analyzeCompetitors
 *
 * Composes data from multiple endpoints to give a side-by-side comparison
 * of the user vs their competitors: followers, smart followers, engagement
 * score, and (when available) mindshare.
 *
 * Strategy:
 *   1. Fetch the user's competitor list from /user/competitors
 *   2. For each competitor + the user, fetch engagement metrics
 *   3. Return a comparison table the LLM can narrate
 *
 * This is a multi-call tool — it makes N+1 requests (competitors list + one
 * per handle).  It's intentionally limited to top 5 competitors to keep
 * latency reasonable.
 *
 * Backend endpoints:
 *   GET /user/competitors
 *   GET /dataroom/engagement/metrics?handle=...
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CompetitorEntry {
  competitor_handle: string;
  match_score?: number | null;
}

interface AccountMetric {
  followers_count: number | null;
  followings_count: number | null;
  smart_followers_count: number | null;
  engagement_score: number | null;
}

interface MetricsPayload {
  handle: string;
  account_metrics: AccountMetric[];
}

interface ComparisonRow {
  handle: string;
  isUser: boolean;
  followers: string;
  smartFollowers: string;
  smartFollowerRatio: string;
  engagementScore: string;
  matchScore: string | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function fetchMetricsForHandle(
  handle: string,
  authHeader: string
): Promise<AccountMetric | null> {
  const res = await fetchBackend<MetricsPayload>({
    path: "/dataroom/engagement/metrics",
    authHeader,
    params: { handle },
  });
  if (!res.ok) return null;
  return res.data?.account_metrics?.[0] ?? null;
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createAnalyzeCompetitorsTool(authHeader: string | null) {
  return tool({
    description:
      "Compare the user's account against their competitors — side-by-side metrics " +
      "including followers, smart followers, engagement score, and quality ratio. " +
      "Use when the user asks 'how do I compare to competitors?', 'competitor analysis', " +
      "'benchmark my account', or mentions wanting to see how they stack up. " +
      "Pulls the competitor list from the user's saved competitors on Dopamyn.",
    inputSchema: z.object({
      handles: z
        .array(z.string())
        .optional()
        .describe(
          "Specific handles to compare against (without @). If omitted, uses the user's saved competitor list."
        ),
      includeMyAccount: z
        .boolean()
        .default(true)
        .describe("Include the authenticated user's own account in the comparison."),
    }),
    execute: async ({ handles, includeMyAccount }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      // Step 1: Get competitor handles
      let competitorHandles: CompetitorEntry[] = [];

      if (handles && handles.length > 0) {
        competitorHandles = handles.map((h) => ({
          competitor_handle: h.replace(/^@/, ""),
        }));
      } else {
        // Fetch from the user's saved competitors
        const compRes = await fetchBackend<CompetitorEntry[] | { competitors: CompetitorEntry[] }>({
          path: "/user/competitors",
          authHeader,
        });

        if (compRes.ok) {
          const raw = compRes.data;
          competitorHandles = Array.isArray(raw)
            ? raw
            : (raw as { competitors: CompetitorEntry[] })?.competitors ?? [];
        }
      }

      if (competitorHandles.length === 0 && !includeMyAccount) {
        return {
          success: false,
          error:
            "No competitors found. The user hasn't saved any competitors on Dopamyn yet. " +
            "Suggest they add competitors from the Competitors page, or provide specific handles to compare.",
        };
      }

      // Cap at 5 to keep latency reasonable
      const topCompetitors = competitorHandles.slice(0, 5);

      // Step 2: Fetch metrics in parallel
      const fetchPromises: Promise<{
        handle: string;
        isUser: boolean;
        matchScore: number | null;
        metrics: AccountMetric | null;
      }>[] = [];

      // User's own account
      if (includeMyAccount) {
        fetchPromises.push(
          fetchMetricsForHandle("", authHeader!).then((metrics) => ({
            handle: "you",
            isUser: true,
            matchScore: null,
            metrics,
          }))
        );
      }

      // Competitor accounts
      for (const comp of topCompetitors) {
        const h = comp.competitor_handle.replace(/^@/, "");
        fetchPromises.push(
          fetchMetricsForHandle(h, authHeader!).then((metrics) => ({
            handle: h,
            isUser: false,
            matchScore: comp.match_score ?? null,
            metrics,
          }))
        );
      }

      const results = await Promise.all(fetchPromises);

      // Step 3: Build comparison
      const comparison: ComparisonRow[] = results
        .filter((r) => r.metrics != null)
        .map((r) => {
          const m = r.metrics!;
          const smartRatio =
            m.followers_count && m.smart_followers_count
              ? round((m.smart_followers_count / m.followers_count) * 100)
              : null;

          return {
            handle: r.handle,
            isUser: r.isUser,
            followers: fmt(m.followers_count),
            smartFollowers: fmt(m.smart_followers_count),
            smartFollowerRatio: smartRatio != null ? `${smartRatio}%` : "N/A",
            engagementScore:
              m.engagement_score != null
                ? String(round(m.engagement_score))
                : "N/A",
            matchScore:
              r.matchScore != null ? `${round(r.matchScore)}%` : null,
          };
        });

      const failedHandles = results
        .filter((r) => r.metrics == null)
        .map((r) => r.handle);

      return {
        success: true,
        comparison,
        competitorsAnalyzed: comparison.filter((c) => !c.isUser).length,
        ...(failedHandles.length > 0
          ? { failedHandles, note: "Some handles could not be fetched — they may not exist in the Dopamyn database." }
          : {}),
      };
    },
  });
}
