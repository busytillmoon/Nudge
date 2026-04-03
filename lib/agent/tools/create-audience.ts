import { tool } from "ai";
import { z } from "zod";
import { fetchBackend } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AudienceResponse {
  audience?: {
    id: number;
    short_id: string;
    audience_name: string;
    type: string;
    items_count: number;
    folder_id: number | null;
    folder_name: string | null;
  };
  // Backend wraps in generate_response() → { success, message, data }
  // fetchBackend unwraps .data, so we may get the audience directly
  // or nested under .audience
  success?: boolean;
  message?: string;
}

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createCreateAudienceTool(authHeader: string | null) {
  return tool({
    description:
      "Save a group of accounts as a reusable audience/list. Use when the user wants to save " +
      "search results, create a target list, or build an audience from specific handles. " +
      "Supports static lists (specific handles) and dynamic lists (filter-based). " +
      "The user must be subscribed — the backend enforces this.",
    inputSchema: z.object({
      name: z
        .string()
        .describe("Name for the audience (e.g. 'DeFi VCs', 'Potential Partners')"),
      type: z
        .enum(["static", "dynamic"])
        .default("static")
        .describe("static = specific handles saved, dynamic = filter-based (re-evaluates)"),
      handles: z
        .array(z.string())
        .optional()
        .describe(
          "For static audiences: list of X/Twitter handles to include (without @). " +
          "Not needed for dynamic audiences or watchlist-based audiences."
        ),
      watchlistShortId: z
        .string()
        .optional()
        .describe(
          "Create audience from a watchlist's common followers. " +
          "Pass the watchlist short_id — the backend loads followers automatically."
        ),
      filterConfig: z
        .record(z.string(), z.string())
        .optional()
        .describe(
          "For dynamic audiences: filter configuration (same keys as directory filters). " +
          "E.g. { tags: 'vc,founder', quality_score_gte: '40', location: 'USA' }"
        ),
    }),
    execute: async ({ name, type, handles, watchlistShortId, filterConfig }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      try {
        // Build the request body based on audience type
        const body: Record<string, unknown> = {
          audience_name: name,
          type,
        };

        if (type === "static") {
          if (watchlistShortId) {
            // Static from watchlist — backend fetches common followers automatically
            body.filter_config = {
              watchlist_short_id: watchlistShortId,
              ...(filterConfig || {}),
            };
          } else if (handles?.length) {
            // Static from explicit handles
            body.items = handles.map((h) => ({
              author_handle: h.replace(/^@/, ""),
            }));
          } else {
            return {
              success: false,
              error:
                "Static audiences need either a list of handles or a watchlist short_id. " +
                "Ask the user which accounts they want to save.",
            };
          }
        } else {
          // Dynamic — requires filter_config
          if (!filterConfig || Object.keys(filterConfig).length === 0) {
            return {
              success: false,
              error:
                "Dynamic audiences need filter criteria. " +
                "Ask the user what filters to use (tags, location, quality score, etc.).",
            };
          }
          body.filter_config = filterConfig;
        }

        const res = await fetchBackend<AudienceResponse>({
          path: "/audiences/create",
          authHeader,
          method: "POST",
          body,
        });

        if (!res.ok) {
          // Subscription-gated — give a helpful message
          if (res.status === 403) {
            return {
              success: false,
              error:
                "Creating audiences requires a Dopamyn subscription. " +
                "Let me know if you'd like to check subscription options.",
              subscriptionRequired: true,
            };
          }
          return {
            success: false,
            error: `Failed to create audience: ${res.error}`,
          };
        }

        const audience = res.data?.audience ?? res.data;
        const shortId =
          (audience as Record<string, unknown>)?.short_id ?? "unknown";
        const itemsCount =
          (audience as Record<string, unknown>)?.items_count ?? 0;

        return {
          success: true,
          audienceName: name,
          shortId,
          type,
          itemsCount,
          href: `/saved-by-you/${shortId}`,
          hint:
            "Tell the user their audience was created successfully. " +
            "Mention how many accounts are in it and provide the link. " +
            "Suggest next steps: use it for outreach, run a campaign targeting this audience, " +
            "or refine it by adding/removing accounts.",
        };
      } catch (error) {
        console.error("createAudience tool error:", error);
        return {
          success: false,
          error: "Something went wrong while creating the audience. Please try again.",
        };
      }
    },
  });
}
