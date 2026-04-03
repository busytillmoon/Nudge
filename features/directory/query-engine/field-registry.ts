/**
 * DOPAMYN QUERY ENGINE — Field Registry
 *
 * Single source of truth for every filterable field.
 * Each entry declares:
 *  - kind (categorical | numeric | text)
 *  - which account types it applies to
 *  - allowed operators
 *  - dependency rules (e.g. role depends on department)
 *  - numeric bounds / validation
 *  - whether timeframe or trend operators are supported
 *  - the legacy API keys used by CommonFollowersFilters
 */

import type {
  AccountType,
  FieldKind,
  CategoricalOperator,
  NumericOperator,
  TextOperator,
  TrendOperator,
  FilterOperator,
} from "./types";

// ---------------------------------------------------------------------------
// Field descriptor
// ---------------------------------------------------------------------------

export interface FieldDescriptor {
  /** Unique field identifier (matches existing CommonFollowersQueryFieldId where possible). */
  id: string;
  /** Human-readable label. */
  label: string;
  /** Field kind. */
  kind: FieldKind;
  /** Which account types can use this field. Empty = both. */
  accountTypes: AccountType[];
  /** Allowed operators for this field. */
  operators: FilterOperator[];
  /** Group label for UI (Categories, Metrics, Text). */
  group: string;
  /** Whether value entry should support X account typeahead suggestions. */
  supportsAccountSearch?: boolean;

  // --- Dependency rules ---
  /** If set, this field is only available when `dependsOn` field has a value. */
  dependsOn?: string;
  /** If true, a referenceAccountId is required in the query payload. */
  requiresReferenceAccount?: boolean;

  // --- Numeric-specific ---
  /** Minimum allowed value (inclusive). */
  min?: number;
  /** Maximum allowed value (inclusive). */
  max?: number;
  /** Whether this field must be non-negative. */
  nonNegative?: boolean;
  /** Whether this field is a percentage (0–100). */
  isPercentage?: boolean;
  /** Whether trend operators (rising/falling/stable) are available. */
  supportsTrend?: boolean;
  /** Whether timeframe can be applied. */
  supportsTimeframe?: boolean;
  /** Whether this field is sortable. */
  sortable?: boolean;

  // --- Legacy API key mapping ---
  /** For categorical: the include filter key sent to the API. */
  apiIncludeKey?: string;
  /** For categorical: the exclude filter key sent to the API. */
  apiExcludeKey?: string;
  /** For categorical: whether match mode (any/all) is supported. */
  hasMatchMode?: boolean;
  /** For numeric: the ≥ filter key sent to the API. */
  apiMinKey?: string;
  /** For numeric: the ≤ filter key sent to the API. */
  apiMaxKey?: string;
  /** For text: the filter key sent to the API. */
  apiTextKey?: string;
  /** Placeholder hint for the UI input. */
  placeholder?: string;
  /** If true, this filter is not yet implemented and should be shown as "Coming Soon". */
  comingSoon?: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const BOTH: AccountType[] = [];
const INDIVIDUAL: AccountType[] = ["individual"];
const ORGANIZATION: AccountType[] = ["organization"];

const CAT_OPS: CategoricalOperator[] = ["includes_any", "excludes_any"];
const CAT_OPS_MATCHMODE: CategoricalOperator[] = ["includes_any", "includes_all", "excludes_any"];
const CAT_OPS_INCLUDE_ONLY: CategoricalOperator[] = ["includes_any"];
const NUM_OPS: NumericOperator[] = ["eq", "gte", "lte", "between"];
const TEXT_OPS: TextOperator[] = ["contains", "equals"];
const TREND_OPS: TrendOperator[] = ["rising", "falling", "stable"];

// ---------------------------------------------------------------------------
// Field definitions
// ---------------------------------------------------------------------------

export const FIELD_REGISTRY: FieldDescriptor[] = [
  // ===== CATEGORICAL FIELDS =====
  {
    id: "tags",
    label: "Tags",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_MATCHMODE,
    group: "Categories",
    hasMatchMode: true,
    apiIncludeKey: "tags",
    apiExcludeKey: "tags_none",
    placeholder: "vc,traders",
  },
  {
    id: "followed_author",
    label: "Followed Authors",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_MATCHMODE,
    group: "Categories",
    requiresReferenceAccount: true,
    supportsAccountSearch: true,
    hasMatchMode: true,
    apiIncludeKey: "followed_watchlist_authors",
    apiExcludeKey: "followed_watchlist_authors_none",
    placeholder: "@vitalik",
  },
  {
    id: "follows",
    label: "Follows",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS,
    group: "Categories",
    supportsAccountSearch: true,
    apiIncludeKey: "follows_handles",
    apiExcludeKey: "not_follows_handles",
    placeholder: "@vitalik,@cz_binance",
  },
  {
    id: "profession",
    label: "Profession",
    kind: "categorical",
    accountTypes: INDIVIDUAL,
    operators: CAT_OPS,
    group: "Categories",
    apiIncludeKey: "profession",
    apiExcludeKey: "profession_none",
    placeholder: "investor/vc",
  },
  {
    id: "role",
    label: "Role",
    kind: "categorical",
    accountTypes: INDIVIDUAL,
    operators: CAT_OPS,
    group: "Categories",
    dependsOn: "company",
    apiIncludeKey: "current_role_title",
    apiExcludeKey: "current_role_title_none",
    placeholder: "founder",
  },
  {
    id: "company",
    label: "Company",
    kind: "categorical",
    accountTypes: INDIVIDUAL,
    operators: CAT_OPS,
    group: "Categories",
    apiIncludeKey: "current_company",
    apiExcludeKey: "current_company_none",
    placeholder: "paradigm",
  },
  {
    id: "location",
    label: "Location",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS,
    group: "Categories",
    apiIncludeKey: "location",
    apiExcludeKey: "location_none",
    placeholder: "united states",
  },
  {
    id: "entity_type",
    label: "Entity Type",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_INCLUDE_ONLY,
    group: "Categories",
    apiIncludeKey: "entityType",
    placeholder: "person",
  },
  {
    id: "asset_class",
    label: "Asset Class",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS,
    group: "Categories",
    apiIncludeKey: "asset_class",
    apiExcludeKey: "asset_class_none",
    placeholder: "defi",
  },
  {
    id: "department",
    label: "Department",
    kind: "categorical",
    accountTypes: INDIVIDUAL,
    operators: CAT_OPS,
    group: "Categories",
    apiIncludeKey: "department",
    apiExcludeKey: "department_none",
    placeholder: "engineering",
  },
  {
    id: "project",
    label: "Project",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_MATCHMODE,
    group: "Categories",
    supportsAccountSearch: true,
    hasMatchMode: true,
    apiIncludeKey: "project",
    apiExcludeKey: "project_none",
    placeholder: "ethereum",
  },
  {
    id: "narrative",
    label: "Narrative",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_MATCHMODE,
    group: "Categories",
    hasMatchMode: true,
    apiIncludeKey: "narrative",
    apiExcludeKey: "narrative_none",
    placeholder: "restaking",
  },
  {
    id: "tge_status",
    label: "TGE Status",
    kind: "categorical",
    accountTypes: ORGANIZATION,
    operators: CAT_OPS_INCLUDE_ONLY,
    group: "Categories",
    apiIncludeKey: "tge_status",
    placeholder: "launched",
    comingSoon: true,
  },
  {
    id: "mega_event",
    label: "Mega Event",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_INCLUDE_ONLY,
    group: "Categories",
    apiIncludeKey: "megaEventId",
    placeholder: "event id",
  },
  {
    id: "event",
    label: "Event",
    kind: "categorical",
    accountTypes: BOTH,
    operators: CAT_OPS_INCLUDE_ONLY,
    group: "Categories",
    apiIncludeKey: "eventId",
    placeholder: "event id",
  },

  // ===== NUMERIC FIELDS =====
  {
    id: "authors_followed",
    label: "Authors Followed",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    requiresReferenceAccount: true,
    apiMinKey: "watchlist_authors_followed_count_gte",
    apiMaxKey: "watchlist_authors_followed_count_lte",
  },
  {
    id: "quality_score",
    label: "Quality Score",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    isPercentage: true,
    min: 0,
    max: 100,
    sortable: true,
    apiMinKey: "quality_score_gte",
    apiMaxKey: "quality_score_lte",
  },
  {
    id: "score",
    label: "Dope Score",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    apiMinKey: "score_gte",
    apiMaxKey: "score_lte",
  },
  {
    id: "followers",
    label: "Followers",
    kind: "numeric",
    accountTypes: BOTH,
    operators: [...NUM_OPS, ...TREND_OPS],
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTrend: true,
    apiMinKey: "followers_count_gte",
    apiMaxKey: "followers_count_lte",
  },
  {
    id: "smart_followers",
    label: "Smart Followers",
    kind: "numeric",
    accountTypes: BOTH,
    operators: [...NUM_OPS, ...TREND_OPS],
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTrend: true,
    apiMinKey: "smart_followers_count_gte",
    apiMaxKey: "smart_followers_count_lte",
  },
  {
    id: "average_views_7day",
    label: "Avg. Views (7d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "average_views_7day_gte",
    apiMaxKey: "average_views_7day_lte",
  },
  {
    id: "average_views_30day",
    label: "Avg. Views (30d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "average_views_30day_gte",
    apiMaxKey: "average_views_30day_lte",
  },
  {
    id: "total_tweets_30day",
    label: "Posts (30d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "total_tweets_30day_gte",
    apiMaxKey: "total_tweets_30day_lte",
  },
  {
    id: "total_engagements_30day",
    label: "Engagements (30d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "total_engagements_30day_gte",
    apiMaxKey: "total_engagements_30day_lte",
  },
  {
    id: "followings_count",
    label: "Following",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    apiMinKey: "followings_count_gte",
    apiMaxKey: "followings_count_lte",
  },
  {
    id: "influencers_count",
    label: "Influencers Count",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    apiMinKey: "influencers_count_gte",
    apiMaxKey: "influencers_count_lte",
  },
  {
    id: "venture_capitals_count",
    label: "VC Count",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    apiMinKey: "venture_capitals_count_gte",
    apiMaxKey: "venture_capitals_count_lte",
  },
  {
    id: "projects_count",
    label: "Projects Count",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    apiMinKey: "projects_count_gte",
    apiMaxKey: "projects_count_lte",
  },
  {
    id: "total_likes_30day",
    label: "Likes (30d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "total_likes_30day_gte",
    apiMaxKey: "total_likes_30day_lte",
  },
  {
    id: "total_retweets_30day",
    label: "Reposts (30d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "total_retweets_30day_gte",
    apiMaxKey: "total_retweets_30day_lte",
  },
  {
    id: "total_replies_30day",
    label: "Replies (30d)",
    kind: "numeric",
    accountTypes: BOTH,
    operators: NUM_OPS,
    group: "Metrics",
    nonNegative: true,
    sortable: true,
    supportsTimeframe: true,
    apiMinKey: "total_replies_30day_gte",
    apiMaxKey: "total_replies_30day_lte",
  },

  // ===== TEXT FIELDS =====
  {
    id: "handle",
    label: "Handle",
    kind: "text",
    accountTypes: BOTH,
    operators: TEXT_OPS,
    group: "Text",
    supportsAccountSearch: true,
    apiTextKey: "handleSearchKey",
    placeholder: "cz_binance",
  },
];

// ---------------------------------------------------------------------------
// Lookup maps
// ---------------------------------------------------------------------------

export const FIELD_BY_ID: Record<string, FieldDescriptor> = Object.fromEntries(
  FIELD_REGISTRY.map((f) => [f.id, f])
);

/**
 * Get fields available for the given account type.
 * If accountType is undefined, returns all fields.
 */
export function getFieldsForAccountType(accountType?: AccountType): FieldDescriptor[] {
  if (!accountType) return FIELD_REGISTRY;
  return FIELD_REGISTRY.filter(
    (f) => f.accountTypes.length === 0 || f.accountTypes.includes(accountType)
  );
}

/**
 * Get fields grouped by their `group` property.
 */
export function getFieldsByGroup(
  accountType?: AccountType
): Map<string, FieldDescriptor[]> {
  const fields = getFieldsForAccountType(accountType);
  const groups = new Map<string, FieldDescriptor[]>();
  for (const field of fields) {
    if (!groups.has(field.group)) groups.set(field.group, []);
    groups.get(field.group)!.push(field);
  }
  return groups;
}

/**
 * Check whether a field is available given the current account type and
 * active filters (for dependency checking).
 */
export function isFieldAvailable(
  fieldId: string,
  accountType?: AccountType,
  activeFieldIds?: Set<string>
): boolean {
  const field = FIELD_BY_ID[fieldId];
  if (!field) return false;

  // Account type gating
  if (
    accountType &&
    field.accountTypes.length > 0 &&
    !field.accountTypes.includes(accountType)
  ) {
    return false;
  }

  // Dependency check
  if (field.dependsOn && activeFieldIds && !activeFieldIds.has(field.dependsOn)) {
    return false;
  }

  // Coming-soon fields are not yet functional
  if (field.comingSoon) {
    return false;
  }

  return true;
}

/**
 * Get sortable field descriptors.
 */
export function getSortableFields(accountType?: AccountType): FieldDescriptor[] {
  return getFieldsForAccountType(accountType).filter((f) => f.sortable);
}
