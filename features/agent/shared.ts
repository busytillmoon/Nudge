import type { DirectoryFilterParams } from "@/features/directory/types";
import type { QueryPayload } from "@/features/directory/query-engine";

// ---------------------------------------------------------------------------
// Data sources
// ---------------------------------------------------------------------------

export type DataSource = "directory" | "common_followers" | "audience" | "watchlist";

// ---------------------------------------------------------------------------
// User context — passed from frontend (sidebar data)
// ---------------------------------------------------------------------------

export type UserWatchlistContext = {
  short_id: string;
  name: string;
  items_count: number;
};

export type UserAudienceContext = {
  short_id: string;
  name: string;
  type: "static" | "dynamic";
  items_count: number;
};

export type UserContext = {
  watchlists: UserWatchlistContext[];
  audiences: UserAudienceContext[];
};

// ---------------------------------------------------------------------------
// Preview item (shared across all sources)
// ---------------------------------------------------------------------------

export type AskAIPreviewItem = {
  handle: string;
  name: string;
  profileImage?: string;
  profession?: string;
  location?: string;
  followers: number;
  qualityScore: number;
  tags: string[];
};

// ---------------------------------------------------------------------------
// Search result (discriminated by source)
// ---------------------------------------------------------------------------

type BaseSearchResult = {
  source: DataSource;
  sourceId?: string;
  sourceName?: string;
  summary: string;
  assumptions: string[];
  href: string;
  filterLabels: string[];
  preview: {
    totalCount: number;
    items: AskAIPreviewItem[];
  } | null;
};

export type DirectorySearchResult = BaseSearchResult & {
  source: "directory";
  filters: DirectoryFilterParams;
  queryPayload: QueryPayload;
};

export type CommonFollowersSearchResult = BaseSearchResult & {
  source: "common_followers";
  watchlistShortId: string;
  commonFollowersFilters: Record<string, string>;
};

export type AudienceSearchResult = BaseSearchResult & {
  source: "audience";
  audienceShortId: string;
};

export type WatchlistSearchResult = BaseSearchResult & {
  source: "watchlist";
  watchlistShortId: string;
};

export type AskAISearchResult =
  | DirectorySearchResult
  | CommonFollowersSearchResult
  | AudienceSearchResult
  | WatchlistSearchResult;

// ---------------------------------------------------------------------------
// Request / Response
// ---------------------------------------------------------------------------

export type DirectoryAssistantFieldOption = {
  value: string;
  label: string;
};

export type DirectoryAssistantCatalog = Partial<
  Record<string, DirectoryAssistantFieldOption[]>
>;
