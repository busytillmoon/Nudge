import type { DirectoryFilterParams } from "../types";
import type { QueryPayload } from "../query-engine";

export type DirectoryAssistantFieldOption = {
  value: string;
  label: string;
};

export type DirectoryAssistantCatalog = Partial<
  Record<string, DirectoryAssistantFieldOption[]>
>;

export type DirectoryAssistantPreviewItem = {
  handle: string;
  name: string;
  profileImage?: string;
  profession?: string;
  location?: string;
  followers: number;
  qualityScore: number;
  tags: string[];
};

export type DirectoryAssistantSearchResult = {
  summary: string;
  assumptions: string[];
  href: string;
  filters: DirectoryFilterParams;
  queryPayload: QueryPayload;
  filterLabels: string[];
  preview: {
    totalCount: number;
    items: DirectoryAssistantPreviewItem[];
  } | null;
};

export type DirectoryAssistantRequest = {
  query: string;
  availableOptions?: DirectoryAssistantCatalog;
  currentSearch?: DirectoryAssistantSearchResult | null;
};

export type DirectoryAssistantResponse = {
  message: string;
  search: DirectoryAssistantSearchResult | null;
  debug?: {
    source: "ai" | "fallback" | "error";
    reason?: string;
    model?: string;
  };
};

type SearchParamsLike = Pick<URLSearchParams, "get" | "entries"> | null;

export const DIRECTORY_ASSISTANT_URL_FILTER_KEYS = [
  "profession",
  "profession_none",
  "tags",
  "tags_all",
  "tags_none",
  "followed_watchlist_authors",
  "followed_watchlist_authors_all",
  "followed_watchlist_authors_none",
  "current_role_title",
  "current_role_title_none",
  "current_company",
  "current_company_none",
  "handleSearchKey",
  "megaEventId",
  "eventId",
  "entityType",
  "asset_class",
  "department",
  "project",
  "narrative",
  "location",
  "location_none",
  "watchlist_authors_followed_count_gte",
  "watchlist_authors_followed_count_lte",
  "quality_score_gte",
  "quality_score_lte",
  "score_gte",
  "score_lte",
  "followers_count_gte",
  "followers_count_lte",
  "smart_followers_count_gte",
  "smart_followers_count_lte",
  "average_views_7day_gte",
  "average_views_7day_lte",
  "average_views_30day_gte",
  "average_views_30day_lte",
  "total_tweets_30day_gte",
  "total_tweets_30day_lte",
  "total_engagements_30day_gte",
  "total_engagements_30day_lte",
  "followings_count_gte",
  "followings_count_lte",
  "influencers_count_gte",
  "influencers_count_lte",
  "venture_capitals_count_gte",
  "venture_capitals_count_lte",
  "projects_count_gte",
  "projects_count_lte",
  "total_likes_30day_gte",
  "total_likes_30day_lte",
  "total_retweets_30day_gte",
  "total_retweets_30day_lte",
  "total_replies_30day_gte",
  "total_replies_30day_lte",
  "tge_status",
  "is_verified",
  "is_smart_follower",
  "follows_handles",
  "not_follows_handles",
] as const satisfies ReadonlyArray<keyof DirectoryFilterParams>;

const DIRECTORY_FILTER_TO_API_KEY: Record<keyof DirectoryFilterParams, string> = {
  handles: "handle",
  profession: "profession",
  profession_none: "profession_none",
  tags: "tags",
  tags_all: "tags_all",
  tags_none: "tags_none",
  followed_watchlist_authors: "followed_watchlist_authors",
  followed_watchlist_authors_all: "followed_watchlist_authors_all",
  followed_watchlist_authors_none: "followed_watchlist_authors_none",
  current_role_title: "current_role_title",
  current_role_title_none: "current_role_title_none",
  current_company: "current_company",
  current_company_none: "current_company_none",
  handleSearchKey: "handle_search_key",
  megaEventId: "mega_event_calendar_api_ids",
  eventId: "event_api_ids",
  entityType: "entity_type",
  asset_class: "asset_class",
  asset_class_none: "asset_class_none",
  department: "department",
  department_none: "department_none",
  project: "project",
  project_all: "project_all",
  project_none: "project_none",
  narrative: "narrative",
  narrative_all: "narrative_all",
  narrative_none: "narrative_none",
  location: "location",
  location_none: "location_none",
  watchlist_authors_followed_count_gte: "watchlist_authors_followed_count_gte",
  watchlist_authors_followed_count_lte: "watchlist_authors_followed_count_lte",
  quality_score_gte: "quality_score_gte",
  quality_score_lte: "quality_score_lte",
  score_gte: "score_gte",
  score_lte: "score_lte",
  followers_count_gte: "followers_count_gte",
  followers_count_lte: "followers_count_lte",
  smart_followers_count_gte: "smart_followers_count_gte",
  smart_followers_count_lte: "smart_followers_count_lte",
  average_views_7day_gte: "average_views_7day_gte",
  average_views_7day_lte: "average_views_7day_lte",
  average_views_30day_gte: "average_views_30day_gte",
  average_views_30day_lte: "average_views_30day_lte",
  total_tweets_30day_gte: "total_tweets_30day_gte",
  total_tweets_30day_lte: "total_tweets_30day_lte",
  total_engagements_30day_gte: "total_engagements_30day_gte",
  total_engagements_30day_lte: "total_engagements_30day_lte",
  followings_count_gte: "followings_count_gte",
  followings_count_lte: "followings_count_lte",
  influencers_count_gte: "influencers_count_gte",
  influencers_count_lte: "influencers_count_lte",
  venture_capitals_count_gte: "venture_capitals_count_gte",
  venture_capitals_count_lte: "venture_capitals_count_lte",
  projects_count_gte: "projects_count_gte",
  projects_count_lte: "projects_count_lte",
  total_likes_30day_gte: "total_likes_30day_gte",
  total_likes_30day_lte: "total_likes_30day_lte",
  total_retweets_30day_gte: "total_retweets_30day_gte",
  total_retweets_30day_lte: "total_retweets_30day_lte",
  total_replies_30day_gte: "total_replies_30day_gte",
  total_replies_30day_lte: "total_replies_30day_lte",
  tge_status: "tge_status",
  is_verified: "is_verified",
  is_smart_follower: "is_smart_follower",
  follows_handles: "follows_handles",
  not_follows_handles: "not_follows_handles",
  follows_author_ids: "",
  not_follows_author_ids: ""
};

function appendFilterValue(
  params: URLSearchParams,
  key: string,
  value: string | string[]
) {
  if (Array.isArray(value)) {
    if (value.length > 0) {
      params.set(key, value.join(","));
    }
    return;
  }

  const trimmed = value.trim();
  if (trimmed) {
    params.set(key, trimmed);
  }
}

export function sanitizeDirectoryFilterParams(
  filters: DirectoryFilterParams
): DirectoryFilterParams {
  const next: DirectoryFilterParams = {};

  for (const key of DIRECTORY_ASSISTANT_URL_FILTER_KEYS) {
    const rawValue = filters[key];
    if (typeof rawValue !== "string") continue;
    const value = rawValue.trim();
    if (value) {
      next[key] = value;
    }
  }

  if ((filters.handles?.length ?? 0) > 0) {
    next.handles = filters.handles
      ?.map((handle) => handle.trim().replace(/^@+/, ""))
      .filter(Boolean);
  }

  return next;
}

export function parseDirectoryFiltersFromSearchParams(
  searchParams: SearchParamsLike
): DirectoryFilterParams {
  const filters: DirectoryFilterParams = {};

  if (!searchParams) return filters;

  for (const key of DIRECTORY_ASSISTANT_URL_FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value) {
      filters[key] = value;
    }
  }

  const handles = searchParams.get("handles");
  if (handles) {
    const parsedHandles = handles
      .split(",")
      .map((handle) => handle.trim().replace(/^@+/, ""))
      .filter(Boolean);

    if (parsedHandles.length > 0) {
      filters.handles = parsedHandles;
    }
  }

  return sanitizeDirectoryFilterParams(filters);
}

export function buildDirectoryAssistantHref(
  filters: DirectoryFilterParams
): string {
  const urlFilters = sanitizeDirectoryFilterParams(filters);
  const params = new URLSearchParams();

  for (const key of DIRECTORY_ASSISTANT_URL_FILTER_KEYS) {
    const value = urlFilters[key];
    if (typeof value === "string" && value.trim()) {
      params.set(key, value.trim());
    }
  }

  if ((urlFilters.handles?.length ?? 0) > 0) {
    params.set("handles", urlFilters.handles!.join(","));
  }

  const query = params.toString();
  return query ? `/directory/all?${query}` : "/directory/all";
}

export function buildDirectoryApiSearchParams(
  filters: DirectoryFilterParams,
  options?: {
    limit?: number;
    start?: number;
    sortBy?: string;
  }
): URLSearchParams {
  const params = new URLSearchParams();
  const sanitized = sanitizeDirectoryFilterParams(filters);

  if (typeof options?.start === "number") {
    params.set("start", String(options.start));
  }

  if (typeof options?.limit === "number") {
    params.set("limit", String(options.limit));
  }

  if (options?.sortBy) {
    params.set("sort_by", options.sortBy);
  }

  for (const [key, apiKey] of Object.entries(DIRECTORY_FILTER_TO_API_KEY) as Array<
    [keyof DirectoryFilterParams, string]
  >) {
    const value = sanitized[key];

    if (typeof value === "string") {
      appendFilterValue(params, apiKey, value);
      continue;
    }

    if (Array.isArray(value)) {
      appendFilterValue(params, apiKey, value);
    }
  }

  if ((sanitized.handles?.length ?? 0) > 0) {
    params.set("handle", sanitized.handles!.join(","));
  }

  return params;
}
