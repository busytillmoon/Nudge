/**
 * Common-followers pipeline for the Ask AI assistant.
 * Builds filters, fetches previews, and constructs hrefs for the
 * common-followers (watchlist follower overlap) data source.
 */

import type { AskAIPreviewItem } from "./shared";
import { AGENT_EXPOSED_COMMON_FOLLOWERS_FILTER_KEYS } from "./agent-exposed-common-followers-config";

const COMMON_FOLLOWERS_BACKEND_API_BASE_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

// ---------------------------------------------------------------------------
// Common-followers filter keys (subset that the AI can generate)
// ---------------------------------------------------------------------------

export const CF_FILTER_KEYS = AGENT_EXPOSED_COMMON_FOLLOWERS_FILTER_KEYS;

export type CommonFollowersFilterMap = Record<string, string>;

// ---------------------------------------------------------------------------
// Href builder
// ---------------------------------------------------------------------------

export function buildCommonFollowersHref(
  shortId: string,
  filters: CommonFollowersFilterMap
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs
    ? `/common-followers/${shortId}?${qs}`
    : `/common-followers/${shortId}`;
}

// ---------------------------------------------------------------------------
// Preview fetcher
// ---------------------------------------------------------------------------

type CommonFollowerAccount = {
  author_handle: string;
  followers_count: number;
  smart_followers_count: number;
  tags: string[];
  profile_image_url: string;
  profession?: string[] | string | null;
  account_based_in?: string | null;
  average_views_30day: number | string | null;
};

type CommonFollowersAPIResponse = {
  is_more_data: boolean;
  result: CommonFollowerAccount[];
  watchlist_info: {
    short_id: string;
    total_followers: number;
  };
};

export async function fetchCommonFollowersPreview(
  shortId: string,
  filters: CommonFollowersFilterMap,
  authHeader: string | null
): Promise<{ totalCount: number; items: AskAIPreviewItem[] } | null> {
  if (!authHeader) return null;

  const params = new URLSearchParams({
    short_id: shortId,
    sort_by: "followers_count_desc",
    start: "0",
    limit: "5",
  });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }

  try {
    const response = await fetch(
      `${COMMON_FOLLOWERS_BACKEND_API_BASE_URL}/common-followers/summary-v2?${params.toString()}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: authHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error(
        "Common-followers preview error:",
        response.status,
        await response.text()
      );
      return null;
    }

    const data = (await response.json()) as CommonFollowersAPIResponse;
    const items: AskAIPreviewItem[] = (data.result ?? [])
      .slice(0, 5)
      .map((account) => {
        const prof = Array.isArray(account.profession)
          ? account.profession[0]
          : account.profession;
        return {
          handle: `@${account.author_handle}`,
          name: account.author_handle,
          profileImage: account.profile_image_url || undefined,
          profession: prof || undefined,
          location: account.account_based_in || undefined,
          followers: account.followers_count || 0,
          qualityScore: account.smart_followers_count || 0,
          tags: account.tags || [],
        };
      });

    return {
      totalCount: data.watchlist_info?.total_followers ?? items.length,
      items,
    };
  } catch (error) {
    console.error("Common-followers preview request failed:", error);
    return null;
  }
}
