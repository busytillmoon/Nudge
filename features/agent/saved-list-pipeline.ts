/**
 * Saved-list pipeline for the Ask AI assistant.
 * Handles audience and watchlist previews by fetching member handles
 * and enriching via the author-handle-details API.
 */

import type { AskAIPreviewItem } from "./shared";

const GENERAL_BACKEND_API_BASE_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";
const AUDIENCE_BACKEND_API_BASE_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";

// ---------------------------------------------------------------------------
// Href builders
// ---------------------------------------------------------------------------

export function buildAudienceHref(shortId: string): string {
  return `/saved-by-you/${shortId}`;
}

export function buildWatchlistHref(shortId: string): string {
  return `/common-followers/${shortId}`;
}

// ---------------------------------------------------------------------------
// Author enrichment (reuses existing backend endpoint)
// ---------------------------------------------------------------------------

type AuthorDetailsAPI = {
  author_handle: string;
  name: string;
  profile_image_url: string;
  followers_count: number;
  smart_followers_count: number;
  tags: string[];
  bio: string | null;
  tweets_distribution: {
    average_views_30day: string | null;
    [key: string]: unknown;
  };
};

type AuthorDetailsResponse = {
  result: AuthorDetailsAPI[];
  is_more_data: boolean;
};

async function enrichHandles(
  handles: string[],
  authHeader: string
): Promise<AskAIPreviewItem[]> {
  if (handles.length === 0) return [];

  try {
    const response = await fetch(
      `${GENERAL_BACKEND_API_BASE_URL}/user/author-handle-details`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify({
          author_handle: handles,
          sort_by: "followers_count_desc",
          start: 0,
          limit: handles.length,
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error(
        "Author enrichment error:",
        response.status,
        await response.text()
      );
      return handles.map((h) => ({
        handle: `@${h}`,
        name: h,
        followers: 0,
        qualityScore: 0,
        tags: [],
      }));
    }

    const data = (await response.json()) as AuthorDetailsResponse;
    return (data.result ?? []).map((author) => ({
      handle: `@${author.author_handle}`,
      name: author.name || author.author_handle,
      profileImage: author.profile_image_url || undefined,
      followers: author.followers_count || 0,
      qualityScore: author.smart_followers_count || 0,
      tags: author.tags || [],
    }));
  } catch (error) {
    console.error("Author enrichment request failed:", error);
    return handles.map((h) => ({
      handle: `@${h}`,
      name: h,
      followers: 0,
      qualityScore: 0,
      tags: [],
    }));
  }
}

// ---------------------------------------------------------------------------
// Audience preview
// ---------------------------------------------------------------------------

type AudienceMemberProfileAPI = {
  author_handle?: string | null;
  handle?: string | null;
  twitter_name?: string | null;
  name?: string | null;
  profile_image_url?: string | null;
  followers_count?: number | null;
  smart_followers_count?: number | null;
  quality_score?: number | null;
  tags?: string[] | null;
  profession?: string | null;
  primary_profession?: string | null;
  location?: string | null;
};

type AudienceMembersAPI = {
  profiles?: AudienceMemberProfileAPI[];
  items?: AudienceMemberProfileAPI[];
  total_count?: number;
  total?: number;
};

function getPreviewHandle(profile: AudienceMemberProfileAPI): string {
  return String(profile.author_handle ?? profile.handle ?? "")
    .replace(/^@+/, "")
    .trim();
}

function mapProfilesToPreviewItems(
  profiles: AudienceMemberProfileAPI[]
): AskAIPreviewItem[] {
  return profiles
    .map((profile) => {
      const handle = getPreviewHandle(profile);
      if (!handle) return null;

      return {
        handle: `@${handle}`,
        name: profile.twitter_name || profile.name || handle,
        profileImage: profile.profile_image_url || undefined,
        profession:
          profile.profession || profile.primary_profession || undefined,
        location: profile.location || undefined,
        followers: profile.followers_count || 0,
        qualityScore:
          profile.smart_followers_count || profile.quality_score || 0,
        tags: profile.tags || [],
      };
    })
    .filter((item): item is AskAIPreviewItem => item !== null);
}

export async function fetchAudiencePreview(
  shortId: string,
  authHeader: string | null
): Promise<{ totalCount: number; items: AskAIPreviewItem[] } | null> {
  if (!authHeader) return null;

  try {
    const response = await fetch(
      `${AUDIENCE_BACKEND_API_BASE_URL}/audiences/${encodeURIComponent(
        shortId
      )}/members?start=0&limit=5&sort_by=quality_score_desc`,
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
        "Audience preview error:",
        response.status,
        await response.text()
      );
      return null;
    }

    const data = (await response.json()) as AudienceMembersAPI;
    const rawProfiles = Array.isArray(data.profiles)
      ? data.profiles
      : Array.isArray(data.items)
        ? data.items
        : [];

    const previewItems = mapProfilesToPreviewItems(rawProfiles).slice(0, 5);
    if (previewItems.length > 0) {
      return {
        totalCount: data.total_count ?? data.total ?? previewItems.length,
        items: previewItems,
      };
    }

    const handles = rawProfiles.map(getPreviewHandle).filter(Boolean).slice(0, 5);
    const items = await enrichHandles(handles, authHeader);

    return {
      totalCount: data.total_count ?? data.total ?? handles.length,
      items,
    };
  } catch (error) {
    console.error("Audience preview request failed:", error);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Watchlist preview
// ---------------------------------------------------------------------------

type WatchlistGetAPI = {
  watchlist_id: number;
  short_id: string;
  watchlist_name: string;
  items: Array<{ author_handle: string; id: number }>;
  items_count: number;
};

export async function fetchWatchlistPreview(
  shortId: string,
  authHeader: string | null
): Promise<{ totalCount: number; items: AskAIPreviewItem[] } | null> {
  if (!authHeader) return null;

  try {
    const response = await fetch(
      `${GENERAL_BACKEND_API_BASE_URL}/watchlists/get?short_id=${encodeURIComponent(
        shortId
      )}`,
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
        "Watchlist preview error:",
        response.status,
        await response.text()
      );
      return null;
    }

    const data = (await response.json()) as WatchlistGetAPI;
    const handles = (data.items ?? [])
      .map((item) => item.author_handle)
      .filter(Boolean)
      .slice(0, 5);

    const items = await enrichHandles(handles, authHeader);

    return {
      totalCount: data.items_count ?? handles.length,
      items,
    };
  } catch (error) {
    console.error("Watchlist preview request failed:", error);
    return null;
  }
}
