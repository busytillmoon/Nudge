/**
 * Tab-specific column visibility presets for the unified Directory table.
 * All columns exist in the table and appear in the View/Adjust columns popup.
 * Initially all columns are HIDDEN; each tab preset makes only its relevant columns visible.
 */

import type { DirectoryTabId } from "./directoryTabs";

/**
 * Default width per column ID. Used for dynamic column templates—widths apply per column
 * regardless of visibility, so newly shown columns get correct widths immediately.
 */
export const DIRECTORY_COLUMN_WIDTHS: Record<string, string> = {
  entity: "minmax(300px, 2fr)",
  social: "160px",
  ecosystems: "160px",
  sectorFocus: "160px",
  score: "140px",

  followers: "140px",
  smartFollowers: "140px",
  avgViews7d: "140px",
  avgViews30d: "140px",
  totalTweets30d: "120px",
  totalEngagements30d: "140px",
  engagement30d: "160px",
  totalLikes30d: "140px",
  totalRetweets30d: "240px",
  totalReplies30d: "140px",
  events: "140px",
  about: "280px",
  followingsCount: "140px",
  associatedProjects: "180px",
  total_tweet_count: "140px",
  total_symbol_count: "140px",
  saveAction: "56px",
};

/** Entity column label per tab (replaces author/project/provider/contact) */
export const ENTITY_COLUMN_LABELS: Record<DirectoryTabId, string> = {
  all: "Author",
  projects: "Project",
  traders: "Trader",
  service_providers: "Service Provider",
  vcs: "VC",
  outreach: "Contact",
  creators: "Creator",
};

/**
 * Default column visibility per tab.
 * true = visible, false = hidden.
 * All columns are explicitly set - nothing defaults; ensures popup shows all and table starts with tab-relevant only visible.
 */
export type ColumnVisibilityPreset = Record<string, boolean>;

/** All column IDs in the directory table (used to ensure popup lists all; initially hidden) */
export const ALL_DIRECTORY_COLUMN_IDS = [
  "entity",
  "social",
  "ecosystems",
  "sectorFocus",
  "events",
  "score",
  "followers",
  "smartFollowers",
  "avgViews7d",
  "avgViews30d",
  "totalTweets30d",
  "totalEngagements30d",
  "engagement30d",
  "totalLikes30d",
  "totalRetweets30d",
  "totalReplies30d",
  "about",
  "followingsCount",
  "associatedProjects",
  "total_tweet_count",
  "total_symbol_count",
] as const;

function preset(
  visibleIds: readonly string[],
  /** Optional extra visible IDs for trader asset class columns (e.g. defi_tweet_count) */
  extraVisible?: string[]
): ColumnVisibilityPreset {
  const visibleSet = new Set([...visibleIds, ...(extraVisible ?? [])]);
  return Object.fromEntries(
    ALL_DIRECTORY_COLUMN_IDS.map((id) => [id, visibleSet.has(id)])
  );
}

/** Base visible columns shared across most tabs */
const BASE_VISIBLE = [
  "entity",
  "social",
  "score",
  "followers",
  "smartFollowers",
  "about",
  "followingsCount",
  "associatedProjects",
] as const;

export const TAB_COLUMN_VISIBILITY: Record<DirectoryTabId, ColumnVisibilityPreset> = {
  all: preset(
    [...BASE_VISIBLE, "avgViews7d", "avgViews30d", "totalTweets30d", "totalEngagements30d", "engagement30d"]
  ),

  projects: preset([
    ...BASE_VISIBLE,
    "ecosystems",
    "avgViews30d",
    "totalEngagements30d",
    "totalLikes30d",
    "totalRetweets30d",
    "totalReplies30d",
  ]),

  creators: preset([
    ...BASE_VISIBLE,
    "events",
    "totalEngagements30d",
    "totalLikes30d",
    "totalRetweets30d",
    "totalReplies30d",
  ]),

  traders: preset([
    ...BASE_VISIBLE,
    "sectorFocus",
    "avgViews7d",
    "avgViews30d",
    "totalTweets30d",
    "totalEngagements30d",
    "total_tweet_count",
    "total_symbol_count",
  ]),

  service_providers: preset([
    ...BASE_VISIBLE,
    "ecosystems",
    "avgViews30d",
    "totalEngagements30d",
    "totalLikes30d",
    "totalRetweets30d",
    "totalReplies30d",
  ]),

  vcs: preset([
    ...BASE_VISIBLE,
    "sectorFocus",
    "avgViews7d",
    "avgViews30d",
    "totalEngagements30d",
    "totalLikes30d",
    "totalRetweets30d",
    "totalReplies30d",
  ]),

  outreach: preset([
    ...BASE_VISIBLE,
    "events",
    "totalEngagements30d",
    "totalLikes30d",
    "totalRetweets30d",
    "totalReplies30d",
  ]),
};
