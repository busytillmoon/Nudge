/**
 * Config-driven mapping between Filter Modal (AudienceFilterConfig) and Table column filters.
 * Enables bidirectional sync: modal ↔ table header filters.
 */

import type * as Ttable from "@tanstack/react-table";
import { createFilterValue } from "@/features/table/utils";

/** Column filter value types supported for sync */
type ColumnFilterValueType = "number-range" | "includes" | "equals";

/**
 * Maps API keys (from AudienceFilterConfig) to table column filter structure.
 * Add entries here to support new filter sync. Tables use columnId to ignore filters for columns they don't have.
 */
export interface FilterSyncMapping {
  /** Table column id that receives this filter */
  columnId: string;
  valueType: ColumnFilterValueType;
  /** For number-range: keys for min/max. For categorical: single key */
  gteKey?: string;
  lteKey?: string;
  key?: string;
}

/**
 * Config for filter sync. Derive from FilterTypeDef or define manually.
 * Extend FILTER_SYNC_MAPPINGS to add new synced filters.
 */
export const FILTER_SYNC_MAPPINGS: FilterSyncMapping[] = [
  { columnId: "score", valueType: "number-range", gteKey: "quality_score_gte", lteKey: "quality_score_lte" },
  { columnId: "followers", valueType: "number-range", gteKey: "followers_count_gte", lteKey: "followers_count_lte" },
  { columnId: "smartFollowers", valueType: "number-range", gteKey: "smart_followers_count_gte", lteKey: "smart_followers_count_lte" },
  { columnId: "avgViews7d", valueType: "number-range", gteKey: "average_views_7day_gte", lteKey: "average_views_7day_lte" },
  { columnId: "avgViews30d", valueType: "number-range", gteKey: "average_views_30day_gte", lteKey: "average_views_30day_lte" },
  { columnId: "totalTweets30d", valueType: "number-range", gteKey: "total_tweets_30day_gte", lteKey: "total_tweets_30day_lte" },
  { columnId: "totalEngagements30d", valueType: "number-range", gteKey: "total_engagements_30day_gte", lteKey: "total_engagements_30day_lte" },
  { columnId: "followingsCount", valueType: "number-range", gteKey: "followings_count_gte", lteKey: "followings_count_lte" },
  { columnId: "associatedProjects", valueType: "includes", key: "project" },
];

/**
 * Convert AudienceFilterConfig to TanStack ColumnFiltersState.
 * Only includes filters that match a mapping. Pass validColumnIds to restrict to columns the table has.
 */
export function filterConfigToColumnFilters(
  config: Record<string, string | undefined> | null | undefined,
  validColumnIds?: Set<string>
): Ttable.ColumnFiltersState {
  if (!config) return [];

  const result: Ttable.ColumnFiltersState = [];
  const seenColumns = new Set<string>();

  for (const mapping of FILTER_SYNC_MAPPINGS) {
    if (validColumnIds && !validColumnIds.has(mapping.columnId)) continue;
    if (seenColumns.has(mapping.columnId)) continue;

    let filterValue: unknown;

    if (mapping.valueType === "number-range" && mapping.gteKey && mapping.lteKey) {
      const gte = config[mapping.gteKey];
      const lte = config[mapping.lteKey];
      if (gte !== undefined && gte !== "" || lte !== undefined && lte !== "") {
        filterValue = createFilterValue({
          type: "number-range",
          value: [gte ?? "", lte ?? ""],
        });
      }
    } else if ((mapping.valueType === "includes" || mapping.valueType === "equals") && mapping.key) {
      const val = config[mapping.key];
      if (val !== undefined && val !== "") {
        filterValue = createFilterValue({
          type: mapping.valueType === "equals" ? "equals" : "includes",
          value: [val],
        });
      }
    }

    if (filterValue) {
      result.push({ id: mapping.columnId, value: filterValue });
      seenColumns.add(mapping.columnId);
    }
  }

  return result;
}

/**
 * Get set of column IDs that have filter mappings (for tables to declare which they support).
 */
export function getFilterSyncColumnIds(): Set<string> {
  return new Set(FILTER_SYNC_MAPPINGS.map((m) => m.columnId));
}

/** Column IDs for ProjectsTable (subset - no avgViews7d, totalTweets30d) */
export const PROJECTS_FILTER_COLUMN_IDS = new Set([
  "score",
  "followers",
  "smartFollowers",
  "avgViews30d",
  "totalEngagements30d",
  "followingsCount",
  "associatedProjects",
]);

/** Column IDs for VCsTable (has avgViews7d) */
export const VCS_FILTER_COLUMN_IDS = new Set([
  ...PROJECTS_FILTER_COLUMN_IDS,
  "avgViews7d",
]);

/** ServiceProvidersTable - same as Projects */
export const SERVICE_PROVIDERS_FILTER_COLUMN_IDS = new Set(PROJECTS_FILTER_COLUMN_IDS);

/** OutreachTable - may have fewer columns; use Projects set for now */
export const OUTREACH_FILTER_COLUMN_IDS = new Set(PROJECTS_FILTER_COLUMN_IDS);

/** API keys that come from table column filters (for clearing on column filter change) */
export function getColumnFilterApiKeys(): string[] {
  const keys: string[] = [];
  for (const m of FILTER_SYNC_MAPPINGS) {
    if (m.gteKey) keys.push(m.gteKey);
    if (m.lteKey) keys.push(m.lteKey);
    if (m.key) keys.push(m.key);
  }
  return keys;
}
