import { tool } from "ai";
import { z } from "zod";
import {
  buildWatchlistHref,
  fetchWatchlistPreview,
} from "@/features/agent/saved-list-pipeline";

export function createSearchWatchlistTool(authHeader: string | null) {
  return tool({
    description:
      "View the accounts IN a watchlist (the tracked accounts themselves, not their followers). Use when the user asks to see the members of a watchlist, or wants to view the watchlist directly.",
    inputSchema: z.object({
      watchlist_short_id: z
        .string()
        .describe("The short_id of the watchlist to view"),
      watchlist_name: z
        .string()
        .optional()
        .describe("Human-readable name of the watchlist"),
      summary: z.string().describe("Short summary of the action"),
      assumptions: z.array(z.string()).default([]),
    }),
    execute: async ({
      watchlist_short_id,
      watchlist_name,
      summary,
      assumptions,
    }) => {
      try {
        const preview = await fetchWatchlistPreview(
          watchlist_short_id,
          authHeader
        );

        return {
          success: true,
          search: {
            source: "watchlist" as const,
            watchlistShortId: watchlist_short_id,
            sourceName: watchlist_name || watchlist_short_id,
            sourceId: watchlist_short_id,
            summary,
            assumptions,
            href: buildWatchlistHref(watchlist_short_id),
            filterLabels: [],
            preview,
          },
        };
      } catch (error) {
        console.error("searchWatchlist tool error:", error);
        return {
          success: false,
          error: "Something went wrong while loading the watchlist. Please try again.",
          search: null,
        };
      }
    },
  });
}
