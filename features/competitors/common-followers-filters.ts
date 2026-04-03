import type { CommonFollowersFilters } from "./api";

export type TagMatchMode = "any" | "all";

export type CommonFollowersNumericFilterKey =
  | "watchlist_authors_followed_count_gte"
  | "watchlist_authors_followed_count_lte"
  | "quality_score_gte"
  | "quality_score_lte"
  | "score_gte"
  | "score_lte"
  | "followers_count_gte"
  | "followers_count_lte"
  | "smart_followers_count_gte"
  | "smart_followers_count_lte"
  | "average_views_7day_gte"
  | "average_views_7day_lte"
  | "average_views_30day_gte"
  | "average_views_30day_lte"
  | "total_tweets_30day_gte"
  | "total_tweets_30day_lte"
  | "total_engagements_30day_gte"
  | "total_engagements_30day_lte"
  | "followings_count_gte"
  | "followings_count_lte"
  | "influencers_count_gte"
  | "influencers_count_lte"
  | "venture_capitals_count_gte"
  | "venture_capitals_count_lte"
  | "projects_count_gte"
  | "projects_count_lte"
  | "total_likes_30day_gte"
  | "total_likes_30day_lte"
  | "total_retweets_30day_gte"
  | "total_retweets_30day_lte"
  | "total_replies_30day_gte"
  | "total_replies_30day_lte";

export type CommonFollowersCategoricalFieldId =
  | "tags"
  | "followed_author"
  | "follows"
  | "profession"
  | "role"
  | "company"
  | "location"
  | "entity_type"
  | "asset_class"
  | "department"
  | "project"
  | "narrative"
  | "tge_status"
  | "mega_event"
  | "event";

type CommonFollowersCategoricalFilterKey =
  | "tags"
  | "tags_all"
  | "tags_none"
  | "followed_watchlist_authors"
  | "followed_watchlist_authors_all"
  | "followed_watchlist_authors_none"
  | "follows_handles"
  | "not_follows_handles"
  | "profession"
  | "profession_none"
  | "current_role_title"
  | "current_role_title_none"
  | "current_company"
  | "current_company_none"
  | "location"
  | "location_none"
  | "entityType"
  | "asset_class"
  | "asset_class_none"
  | "department"
  | "department_none"
  | "project"
  | "project_all"
  | "project_none"
  | "narrative"
  | "narrative_all"
  | "narrative_none"
  | "tge_status"
  | "megaEventId"
  | "eventId";

type CommonFollowersTextFilterKey = "handleSearchKey" | "nameSearchKey";

export type CommonFollowersBooleanFilterKey = "is_verified" | "is_smart_follower";

export type CommonFollowersNumericField = {
  id: string;
  label: string;
  minKey: CommonFollowersNumericFilterKey;
  maxKey: CommonFollowersNumericFilterKey;
};

export type CommonFollowersCategoricalField = {
  id: CommonFollowersCategoricalFieldId;
  label: string;
  includeKey: CommonFollowersCategoricalFilterKey;
  allKey?: CommonFollowersCategoricalFilterKey;
  excludeKey?: CommonFollowersCategoricalFilterKey;
  hasMatchMode?: boolean;
  placeholder?: string;
  /** If true, this filter is not yet implemented and should be shown as "Coming Soon" in the UI. */
  comingSoon?: boolean;
};

export type CommonFollowersTextField = {
  id: "handle" | "name";
  label: string;
  key: CommonFollowersTextFilterKey;
  placeholder?: string;
};

export type CommonFollowersBooleanField = {
  id: string;
  label: string;
  key: CommonFollowersBooleanFilterKey;
};

export const COMMON_FOLLOWERS_NUMERIC_FIELDS: CommonFollowersNumericField[] = [
  {
    id: "authors_followed",
    label: "Authors Followed",
    minKey: "watchlist_authors_followed_count_gte",
    maxKey: "watchlist_authors_followed_count_lte",
  },
  {
    id: "quality_score",
    label: "Quality Score",
    minKey: "quality_score_gte",
    maxKey: "quality_score_lte",
  },
  {
    id: "score",
    label: "Dope Score",
    minKey: "score_gte",
    maxKey: "score_lte",
  },
  {
    id: "followers",
    label: "Followers",
    minKey: "followers_count_gte",
    maxKey: "followers_count_lte",
  },
  {
    id: "smart_followers",
    label: "Smart Followers",
    minKey: "smart_followers_count_gte",
    maxKey: "smart_followers_count_lte",
  },
  {
    id: "average_views_7day",
    label: "Avg. Views (7d)",
    minKey: "average_views_7day_gte",
    maxKey: "average_views_7day_lte",
  },
  {
    id: "average_views_30day",
    label: "Avg. Views (30d)",
    minKey: "average_views_30day_gte",
    maxKey: "average_views_30day_lte",
  },
  {
    id: "total_tweets_30day",
    label: "Posts (30d)",
    minKey: "total_tweets_30day_gte",
    maxKey: "total_tweets_30day_lte",
  },
  {
    id: "total_engagements_30day",
    label: "Engagements (30d)",
    minKey: "total_engagements_30day_gte",
    maxKey: "total_engagements_30day_lte",
  },
  {
    id: "followings_count",
    label: "Following",
    minKey: "followings_count_gte",
    maxKey: "followings_count_lte",
  },
  {
    id: "influencers_count",
    label: "Influencers Count",
    minKey: "influencers_count_gte",
    maxKey: "influencers_count_lte",
  },
  {
    id: "venture_capitals_count",
    label: "VC Count",
    minKey: "venture_capitals_count_gte",
    maxKey: "venture_capitals_count_lte",
  },
  {
    id: "projects_count",
    label: "Projects Count",
    minKey: "projects_count_gte",
    maxKey: "projects_count_lte",
  },
  {
    id: "total_likes_30day",
    label: "Likes (30d)",
    minKey: "total_likes_30day_gte",
    maxKey: "total_likes_30day_lte",
  },
  {
    id: "total_retweets_30day",
    label: "Reposts (30d)",
    minKey: "total_retweets_30day_gte",
    maxKey: "total_retweets_30day_lte",
  },
  {
    id: "total_replies_30day",
    label: "Replies (30d)",
    minKey: "total_replies_30day_gte",
    maxKey: "total_replies_30day_lte",
  },
];

export const COMMON_FOLLOWERS_CATEGORICAL_FIELDS: CommonFollowersCategoricalField[] = [
  {
    id: "tags",
    label: "Tags",
    includeKey: "tags",
    excludeKey: "tags_none",
    hasMatchMode: true,
    placeholder: "vc,traders",
  },
  {
    id: "followed_author",
    label: "Followed Authors",
    includeKey: "followed_watchlist_authors",
    allKey: "followed_watchlist_authors_all",
    excludeKey: "followed_watchlist_authors_none",
    hasMatchMode: true,
    placeholder: "@vitalik",
  },
  {
    id: "follows",
    label: "Follows",
    includeKey: "follows_handles",
    excludeKey: "not_follows_handles",
    placeholder: "@vitalik,@cz_binance",
  },
  {
    id: "profession",
    label: "Profession",
    includeKey: "profession",
    excludeKey: "profession_none",
    placeholder: "investor/vc",
  },
  {
    id: "role",
    label: "Role",
    includeKey: "current_role_title",
    excludeKey: "current_role_title_none",
    placeholder: "founder",
  },
  {
    id: "company",
    label: "Company",
    includeKey: "current_company",
    excludeKey: "current_company_none",
    placeholder: "paradigm",
  },
  {
    id: "location",
    label: "Location",
    includeKey: "location",
    excludeKey: "location_none",
    placeholder: "usa,singapore",
  },
  {
    id: "entity_type",
    label: "Entity Type",
    includeKey: "entityType",
    placeholder: "person",
  },
  {
    id: "asset_class",
    label: "Asset Class",
    includeKey: "asset_class",
    excludeKey: "asset_class_none",
    placeholder: "defi",
  },
  {
    id: "department",
    label: "Department",
    includeKey: "department",
    excludeKey: "department_none",
    placeholder: "engineering",
  },
  {
    id: "project",
    label: "Project",
    includeKey: "project",
    allKey: "project_all",
    excludeKey: "project_none",
    hasMatchMode: true,
    placeholder: "ethereum",
  },
  {
    id: "narrative",
    label: "Narrative",
    includeKey: "narrative",
    allKey: "narrative_all",
    excludeKey: "narrative_none",
    hasMatchMode: true,
    placeholder: "restaking",
  },
  {
    id: "tge_status",
    label: "TGE Status",
    includeKey: "tge_status",
    placeholder: "launched",
    comingSoon: true,
  },
  {
    id: "mega_event",
    label: "Mega Event",
    includeKey: "megaEventId",
    placeholder: "event calendar id",
  },
  {
    id: "event",
    label: "Event",
    includeKey: "eventId",
    placeholder: "event id",
  },
];

export const COMMON_FOLLOWERS_TEXT_FIELDS: CommonFollowersTextField[] = [
  {
    id: "handle",
    label: "Handle",
    key: "handleSearchKey",
    placeholder: "cz_binance",
  },
  {
    id: "name",
    label: "Name",
    key: "nameSearchKey",
    placeholder: "vitalik",
  },
];

export const COMMON_FOLLOWERS_BOOLEAN_FIELDS: CommonFollowersBooleanField[] = [
  {
    id: "is_verified",
    label: "Verified",
    key: "is_verified",
  },
  {
    id: "is_smart_follower",
    label: "Smart Follower",
    key: "is_smart_follower",
  },
];

export type CommonFollowersQueryFieldId =
  | CommonFollowersCategoricalFieldId
  | (typeof COMMON_FOLLOWERS_NUMERIC_FIELDS)[number]["id"]
  | CommonFollowersTextField["id"]
  | CommonFollowersBooleanFilterKey;

export type CommonFollowersRuleOperator =
  | "includes_any"
  | "includes_all"
  | "excludes_any"
  | "gte"
  | "lte"
  | "between"
  | "contains"
  | "equals";

export type CommonFollowersQueryField = {
  id: CommonFollowersQueryFieldId;
  label: string;
  kind: "categorical" | "numeric" | "text" | "boolean";
};

export type CommonFollowersQueryRule = {
  id: string;
  fieldId: CommonFollowersQueryFieldId;
  operator: CommonFollowersRuleOperator;
  value: string;
  valueMax?: string;
};

const CATEGORICAL_FIELD_BY_ID: Record<
  CommonFollowersCategoricalFieldId,
  CommonFollowersCategoricalField
> = Object.fromEntries(
  COMMON_FOLLOWERS_CATEGORICAL_FIELDS.map((field) => [field.id, field])
) as Record<CommonFollowersCategoricalFieldId, CommonFollowersCategoricalField>;

const NUMERIC_FIELD_BY_ID: Record<string, CommonFollowersNumericField> = Object.fromEntries(
  COMMON_FOLLOWERS_NUMERIC_FIELDS.map((field) => [field.id, field])
);

const TEXT_FIELD_BY_ID: Record<CommonFollowersTextField["id"], CommonFollowersTextField> =
  Object.fromEntries(COMMON_FOLLOWERS_TEXT_FIELDS.map((field) => [field.id, field])) as Record<
    CommonFollowersTextField["id"],
    CommonFollowersTextField
  >;

const BOOLEAN_FIELD_BY_KEY: Record<CommonFollowersBooleanFilterKey, CommonFollowersBooleanField> =
  Object.fromEntries(COMMON_FOLLOWERS_BOOLEAN_FIELDS.map((field) => [field.key, field])) as Record<
    CommonFollowersBooleanFilterKey,
    CommonFollowersBooleanField
  >;

export const COMMON_FOLLOWERS_QUERY_FIELDS: CommonFollowersQueryField[] = [
  ...COMMON_FOLLOWERS_CATEGORICAL_FIELDS.map((field) => ({
    id: field.id,
    label: field.label,
    kind: "categorical" as const,
  })),
  ...COMMON_FOLLOWERS_NUMERIC_FIELDS.map((field) => ({
    id: field.id,
    label: field.label,
    kind: "numeric" as const,
  })),
  ...COMMON_FOLLOWERS_TEXT_FIELDS.map((field) => ({
    id: field.id,
    label: field.label,
    kind: "text" as const,
  })),
  ...COMMON_FOLLOWERS_BOOLEAN_FIELDS.map((field) => ({
    id: field.key,
    label: field.label,
    kind: "boolean" as const,
  })),
];

export const COMMON_FOLLOWERS_QUERY_FIELD_BY_ID: Record<
  CommonFollowersQueryFieldId,
  CommonFollowersQueryField
> = Object.fromEntries(COMMON_FOLLOWERS_QUERY_FIELDS.map((field) => [field.id, field])) as Record<
  CommonFollowersQueryFieldId,
  CommonFollowersQueryField
>;

const NUMERIC_FILTER_KEYS = new Set<CommonFollowersNumericFilterKey>(
  COMMON_FOLLOWERS_NUMERIC_FIELDS.flatMap((field) => [field.minKey, field.maxKey])
);

const TEXT_FILTER_KEYS = new Set<CommonFollowersTextFilterKey>(
  COMMON_FOLLOWERS_TEXT_FIELDS.map((field) => field.key)
);

const BOOLEAN_FILTER_KEYS = new Set<CommonFollowersBooleanFilterKey>(
  COMMON_FOLLOWERS_BOOLEAN_FIELDS.map((field) => field.key)
);

function randomRuleId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function parseCsvValues(value?: string): string[] {
  if (!value) return [];
  return [...new Set(value.split(",").map((tag) => tag.trim()).filter(Boolean))];
}

function toCsv(values: string[]): string {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].join(",");
}

function mergeCsv(existingValue: string | undefined, incomingValues: string[]): string {
  return toCsv([...parseCsvValues(existingValue), ...incomingValues]);
}

function cleanNumberValue(value: string | undefined): string {
  return (value ?? "").trim().replace(/,/g, "");
}

export function parseCsvTags(value?: string): string[] {
  return parseCsvValues(value);
}

export function getIncludeMode(filters: CommonFollowersFilters): TagMatchMode {
  return filters.tags_all ? "all" : "any";
}

export function getFieldIncludeMode(
  filters: CommonFollowersFilters,
  fieldId: CommonFollowersCategoricalFieldId
): TagMatchMode {
  if (fieldId === "tags") return getIncludeMode(filters);
  const field = CATEGORICAL_FIELD_BY_ID[fieldId];
  if (field.allKey && filters[field.allKey]) return "all";
  return "any";
}

export function getIncludeTags(filters: CommonFollowersFilters): string[] {
  return parseCsvValues(filters.tags_all ?? filters.tags);
}

export function getExcludeTags(filters: CommonFollowersFilters): string[] {
  return parseCsvValues(filters.tags_none);
}

export function getFieldIncludeValues(
  filters: CommonFollowersFilters,
  fieldId: CommonFollowersCategoricalFieldId
): string[] {
  if (fieldId === "tags") return getIncludeTags(filters);
  const field = CATEGORICAL_FIELD_BY_ID[fieldId];
  if (field.allKey) {
    return parseCsvValues(filters[field.allKey] ?? filters[field.includeKey]);
  }
  return parseCsvValues(filters[field.includeKey]);
}

export function getFieldExcludeValues(
  filters: CommonFollowersFilters,
  fieldId: CommonFollowersCategoricalFieldId
): string[] {
  if (fieldId === "tags") return getExcludeTags(filters);
  const field = CATEGORICAL_FIELD_BY_ID[fieldId];
  if (!field.excludeKey) return [];
  return parseCsvValues(filters[field.excludeKey]);
}

export function withTagFilters(
  prev: CommonFollowersFilters,
  mode: TagMatchMode,
  includeTags: string[],
  excludeTags: string[]
): CommonFollowersFilters {
  const next: CommonFollowersFilters = { ...prev };
  delete next.tags;
  delete next.tags_all;
  delete next.tags_none;

  if (includeTags.length > 0) {
    if (mode === "all") {
      next.tags_all = toCsv(includeTags);
    } else {
      next.tags = toCsv(includeTags);
    }
  }

  if (excludeTags.length > 0) {
    next.tags_none = toCsv(excludeTags);
  }

  return next;
}

export function withFieldFilters(
  prev: CommonFollowersFilters,
  fieldId: CommonFollowersCategoricalFieldId,
  includeValues: string[],
  excludeValues: string[],
  options?: { includeMode?: TagMatchMode }
): CommonFollowersFilters {
  if (fieldId === "tags") {
    return withTagFilters(
      prev,
      options?.includeMode ?? getIncludeMode(prev),
      includeValues,
      excludeValues
    );
  }

  const field = CATEGORICAL_FIELD_BY_ID[fieldId];
  const next: CommonFollowersFilters = { ...prev };

  delete next[field.includeKey];
  if (field.allKey) {
    delete next[field.allKey];
  }
  if (field.excludeKey) {
    delete next[field.excludeKey];
  }

  const includeCsv = toCsv(includeValues);
  const excludeCsv = toCsv(excludeValues);

  if (includeCsv) {
    if (field.allKey && options?.includeMode === "all") {
      next[field.allKey] = includeCsv;
    } else {
      next[field.includeKey] = includeCsv;
    }
  }
  if (excludeCsv && field.excludeKey) {
    next[field.excludeKey] = excludeCsv;
  }

  return next;
}

export function withNumericRange(
  prev: CommonFollowersFilters,
  minKey: CommonFollowersNumericFilterKey,
  maxKey: CommonFollowersNumericFilterKey,
  min: string,
  max: string
): CommonFollowersFilters {
  const next: CommonFollowersFilters = { ...prev };
  const cleanMin = cleanNumberValue(min);
  const cleanMax = cleanNumberValue(max);

  if (cleanMin) next[minKey] = cleanMin;
  else delete next[minKey];

  if (cleanMax) next[maxKey] = cleanMax;
  else delete next[maxKey];

  return next;
}

export function sanitizeCommonFollowersFilters(
  filters: CommonFollowersFilters
): CommonFollowersFilters {
  const next: CommonFollowersFilters = {};

  for (const [key, value] of Object.entries(filters)) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (!trimmed) continue;

    if (NUMERIC_FILTER_KEYS.has(key as CommonFollowersNumericFilterKey)) {
      const numericValue = cleanNumberValue(trimmed);
      if (!numericValue) continue;
      next[key as keyof CommonFollowersFilters] = numericValue;
      continue;
    }

    if (TEXT_FILTER_KEYS.has(key as CommonFollowersTextFilterKey)) {
      next[key as keyof CommonFollowersFilters] = trimmed;
      continue;
    }

    if (BOOLEAN_FILTER_KEYS.has(key as CommonFollowersBooleanFilterKey)) {
      next[key as keyof CommonFollowersFilters] = trimmed;
      continue;
    }

    const csvValue = toCsv(parseCsvValues(trimmed));
    if (!csvValue) continue;
    next[key as keyof CommonFollowersFilters] = csvValue;
  }

  return next;
}

export function countActiveCommonFollowersFilters(filters: CommonFollowersFilters): number {
  const categoricalCount = COMMON_FOLLOWERS_CATEGORICAL_FIELDS.reduce((count, field) => {
    return (
      count +
      getFieldIncludeValues(filters, field.id).length +
      getFieldExcludeValues(filters, field.id).length
    );
  }, 0);

  const numericCount = COMMON_FOLLOWERS_NUMERIC_FIELDS.reduce((count, field) => {
    return count + (filters[field.minKey] ? 1 : 0) + (filters[field.maxKey] ? 1 : 0);
  }, 0);

  const textCount = COMMON_FOLLOWERS_TEXT_FIELDS.reduce((count, field) => {
    return count + (filters[field.key] ? 1 : 0);
  }, 0);

  const booleanCount = COMMON_FOLLOWERS_BOOLEAN_FIELDS.reduce((count, field) => {
    return count + (filters[field.key] ? 1 : 0);
  }, 0);

  return categoricalCount + numericCount + textCount + booleanCount;
}

export type CommonFollowersFilterChip = {
  id: string;
  label: string;
};

export function buildCommonFollowersFilterChips(
  filters: CommonFollowersFilters
): CommonFollowersFilterChip[] {
  const chips: CommonFollowersFilterChip[] = [];

  for (const field of COMMON_FOLLOWERS_CATEGORICAL_FIELDS) {
    const includeValues = getFieldIncludeValues(filters, field.id);
    const excludeValues = getFieldExcludeValues(filters, field.id);

    for (const value of includeValues) {
      chips.push({
        id: `value|include|${field.id}|${encodeURIComponent(value)}`,
        label: `Include ${field.label}: ${value}`,
      });
    }

    for (const value of excludeValues) {
      chips.push({
        id: `value|exclude|${field.id}|${encodeURIComponent(value)}`,
        label: `Exclude ${field.label}: ${value}`,
      });
    }
  }

  for (const field of COMMON_FOLLOWERS_NUMERIC_FIELDS) {
    if (filters[field.minKey]) {
      chips.push({
        id: `numeric|include|${field.id}`,
        label: `Include ${field.label} >= ${filters[field.minKey]}`,
      });
    }
    if (filters[field.maxKey]) {
      chips.push({
        id: `numeric|exclude_above|${field.id}`,
        label: `Exclude ${field.label} > ${filters[field.maxKey]}`,
      });
    }
  }

  for (const field of COMMON_FOLLOWERS_TEXT_FIELDS) {
    const value = filters[field.key];
    if (!value) continue;
    chips.push({
      id: `text|${field.id}`,
      label: `${field.label}: ${value}`,
    });
  }

  for (const field of COMMON_FOLLOWERS_BOOLEAN_FIELDS) {
    const value = filters[field.key];
    if (!value) continue;
    chips.push({
      id: `boolean|${field.id}`,
      label: field.label,
    });
  }

  return chips;
}

export function removeCommonFollowersFilterChip(
  filters: CommonFollowersFilters,
  chipId: string
): CommonFollowersFilters {
  const next: CommonFollowersFilters = { ...filters };

  if (chipId.startsWith("value|")) {
    const [, mode, fieldId, encodedValue] = chipId.split("|");
    const decodedValue = decodeURIComponent(encodedValue ?? "");
    const typedFieldId = fieldId as CommonFollowersCategoricalFieldId;
    const field = CATEGORICAL_FIELD_BY_ID[typedFieldId];
    if (!field || !decodedValue) return next;

    const include = getFieldIncludeValues(next, typedFieldId);
    const exclude = getFieldExcludeValues(next, typedFieldId);

    if (mode === "include") {
      return withFieldFilters(
        next,
        typedFieldId,
        include.filter((value) => value !== decodedValue),
        exclude,
        { includeMode: getIncludeMode(next) }
      );
    }

    if (mode === "exclude") {
      return withFieldFilters(
        next,
        typedFieldId,
        include,
        exclude.filter((value) => value !== decodedValue),
        { includeMode: getIncludeMode(next) }
      );
    }

    return next;
  }

  if (chipId.startsWith("numeric|")) {
    const [, mode, fieldId] = chipId.split("|");
    const field = NUMERIC_FIELD_BY_ID[fieldId];
    if (!field) return next;
    if (mode === "include") delete next[field.minKey];
    if (mode === "exclude_above") delete next[field.maxKey];
    return next;
  }

  if (chipId.startsWith("text|")) {
    const [, fieldId] = chipId.split("|");
    const field = TEXT_FIELD_BY_ID[fieldId as CommonFollowersTextField["id"]];
    if (!field) return next;
    delete next[field.key];
    return next;
  }

  if (chipId.startsWith("boolean|")) {
    const [, fieldId] = chipId.split("|");
    const field = COMMON_FOLLOWERS_BOOLEAN_FIELDS.find((f) => f.id === fieldId);
    if (!field) return next;
    delete next[field.key];
    return next;
  }

  return next;
}

export function createEmptyCommonFollowersQueryRule(
  defaultFieldId: CommonFollowersQueryFieldId = "tags"
): CommonFollowersQueryRule {
  const field = COMMON_FOLLOWERS_QUERY_FIELD_BY_ID[defaultFieldId];
  const operators = getAllowedOperatorsForField(field.id);
  return {
    id: randomRuleId(),
    fieldId: field.id,
    operator: operators[0],
    value: "",
  };
}

export function getAllowedOperatorsForField(
  fieldId: CommonFollowersQueryFieldId
): CommonFollowersRuleOperator[] {
  const field = COMMON_FOLLOWERS_QUERY_FIELD_BY_ID[fieldId];
  if (!field) return ["includes_any"];

  if (field.kind === "numeric") {
    return ["between"];
  }

  if (field.kind === "text") {
    return ["contains", "equals"];
  }

  if (field.kind === "boolean") {
    return ["equals"];
  }

  const categoricalField = CATEGORICAL_FIELD_BY_ID[fieldId as CommonFollowersCategoricalFieldId];
  const operators: CommonFollowersRuleOperator[] = ["includes_any"];
  if (categoricalField?.hasMatchMode) {
    operators.push("includes_all");
  }
  if (categoricalField?.excludeKey) {
    operators.push("excludes_any");
  }
  return operators;
}

export function commonFollowersRulesFromFilters(
  filters: CommonFollowersFilters
): CommonFollowersQueryRule[] {
  const rules: CommonFollowersQueryRule[] = [];

  for (const field of COMMON_FOLLOWERS_CATEGORICAL_FIELDS) {
    if (field.id === "tags") {
      const includeAllValues = parseCsvValues(filters.tags_all);
      const includeAnyValues = parseCsvValues(filters.tags);
      const excludeValues = parseCsvValues(filters.tags_none);

      if (includeAllValues.length) {
        rules.push({
          id: randomRuleId(),
          fieldId: "tags",
          operator: "includes_all",
          value: includeAllValues.join(","),
        });
      } else if (includeAnyValues.length) {
        rules.push({
          id: randomRuleId(),
          fieldId: "tags",
          operator: "includes_any",
          value: includeAnyValues.join(","),
        });
      }

      if (excludeValues.length) {
        rules.push({
          id: randomRuleId(),
          fieldId: "tags",
          operator: "excludes_any",
          value: excludeValues.join(","),
        });
      }
      continue;
    }

    if (field.allKey && field.hasMatchMode) {
      const includeAllValues = parseCsvValues(filters[field.allKey]);
      const includeAnyValues = parseCsvValues(filters[field.includeKey]);
      const excludeValues = field.excludeKey ? parseCsvValues(filters[field.excludeKey]) : [];

      if (includeAllValues.length) {
        rules.push({
          id: randomRuleId(),
          fieldId: field.id,
          operator: "includes_all",
          value: includeAllValues.join(","),
        });
      } else if (includeAnyValues.length) {
        rules.push({
          id: randomRuleId(),
          fieldId: field.id,
          operator: "includes_any",
          value: includeAnyValues.join(","),
        });
      }

      if (excludeValues.length) {
        rules.push({
          id: randomRuleId(),
          fieldId: field.id,
          operator: "excludes_any",
          value: excludeValues.join(","),
        });
      }
      continue;
    }

    const includeValues = parseCsvValues(filters[field.includeKey]);
    const excludeValues = field.excludeKey ? parseCsvValues(filters[field.excludeKey]) : [];

    if (includeValues.length) {
      rules.push({
        id: randomRuleId(),
        fieldId: field.id,
        operator: "includes_any",
        value: includeValues.join(","),
      });
    }

    if (excludeValues.length) {
      rules.push({
        id: randomRuleId(),
        fieldId: field.id,
        operator: "excludes_any",
        value: excludeValues.join(","),
      });
    }
  }

  for (const field of COMMON_FOLLOWERS_NUMERIC_FIELDS) {
    const min = cleanNumberValue(filters[field.minKey]);
    const max = cleanNumberValue(filters[field.maxKey]);
    if (min || max) {
      rules.push({
        id: randomRuleId(),
        fieldId: field.id,
        operator: "between",
        value: min || "",
        valueMax: max || "",
      });
    }
  }

  for (const field of COMMON_FOLLOWERS_TEXT_FIELDS) {
    const textValue = (filters[field.key] ?? "").trim();
    if (!textValue) continue;
    rules.push({
      id: randomRuleId(),
      fieldId: field.id,
      operator: "contains",
      value: textValue,
    });
  }

  for (const field of COMMON_FOLLOWERS_BOOLEAN_FIELDS) {
    const value = filters[field.key];
    if (!value) continue;
    rules.push({
      id: randomRuleId(),
      fieldId: field.id,
      operator: "equals",
      value,
    });
  }

  return rules;
}

export function commonFollowersFiltersFromRules(
  rules: CommonFollowersQueryRule[]
): CommonFollowersFilters {
  const next: CommonFollowersFilters = {};

  for (const rule of rules) {
    const field = COMMON_FOLLOWERS_QUERY_FIELD_BY_ID[rule.fieldId];
    if (!field) continue;

    if (field.kind === "numeric") {
      const numericField = NUMERIC_FIELD_BY_ID[rule.fieldId];
      if (!numericField) continue;
      const cleanValue = cleanNumberValue(rule.value);
      const cleanValueMax = cleanNumberValue(rule.valueMax);
      if (rule.operator === "between") {
        if (cleanValue) next[numericField.minKey] = cleanValue;
        if (cleanValueMax) next[numericField.maxKey] = cleanValueMax;
      } else if (rule.operator === "gte") {
        if (cleanValue) next[numericField.minKey] = cleanValue;
      } else if (rule.operator === "lte") {
        if (cleanValue) next[numericField.maxKey] = cleanValue;
      }
      continue;
    }

    if (field.kind === "text") {
      const textField = TEXT_FIELD_BY_ID[rule.fieldId as CommonFollowersTextField["id"]];
      if (!textField) continue;
      const textValue = (rule.value ?? "").trim();
      if (textValue) {
        next[textField.key] = textValue;
      }
      continue;
    }

    if (field.kind === "boolean") {
      const booleanField = BOOLEAN_FIELD_BY_KEY[rule.fieldId as CommonFollowersBooleanFilterKey];
      if (!booleanField) continue;
      const boolValue = (rule.value ?? "").trim();
      if (boolValue) {
        next[booleanField.key] = boolValue;
      }
      continue;
    }

    const categoricalField = CATEGORICAL_FIELD_BY_ID[rule.fieldId as CommonFollowersCategoricalFieldId];
    if (!categoricalField) continue;
    const values = parseCsvValues(rule.value);
    if (!values.length) continue;

    if (categoricalField.id === "tags") {
      if (rule.operator === "includes_all") {
        next.tags_all = mergeCsv(next.tags_all, values);
        delete next.tags;
      } else if (rule.operator === "excludes_any") {
        next.tags_none = mergeCsv(next.tags_none, values);
      } else {
        next.tags = mergeCsv(next.tags, values);
        delete next.tags_all;
      }
      continue;
    }

    if (rule.operator === "excludes_any" && categoricalField.excludeKey) {
      next[categoricalField.excludeKey] = mergeCsv(next[categoricalField.excludeKey], values);
      continue;
    }

    if (rule.operator === "includes_all" && categoricalField.allKey) {
      next[categoricalField.allKey] = mergeCsv(next[categoricalField.allKey], values);
      delete next[categoricalField.includeKey];
      continue;
    }

    if (categoricalField.allKey) {
      delete next[categoricalField.allKey];
    }
    next[categoricalField.includeKey] = mergeCsv(next[categoricalField.includeKey], values);
  }

  return sanitizeCommonFollowersFilters(next);
}
