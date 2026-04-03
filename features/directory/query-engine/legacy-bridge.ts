/**
 * DOPAMYN QUERY ENGINE — Legacy Bridge
 *
 * Converts between QueryPayload (new model) and CommonFollowersFilters (legacy API).
 * This allows the new query engine to work with the existing backend API while
 * the API is migrated to accept QueryPayload directly.
 */

import type { CommonFollowersFilters } from "@/features/competitors/api";
import type {
  QueryPayload,
  FilterGroup,
  FilterRule,
  CategoricalFilterRule,
  NumericFilterRule,
  TextFilterRule,
  SortRule,
} from "./types";
import { FIELD_BY_ID } from "./field-registry";

// ---------------------------------------------------------------------------
// QueryPayload → CommonFollowersFilters (for API calls)
// ---------------------------------------------------------------------------

/**
 * Flatten a QueryPayload into the legacy CommonFollowersFilters format.
 * Logic groups are flattened (AND semantics only at the API level).
 * Multiple rules on the same field are merged (last-write-wins for numeric/text,
 * union for categorical includes, union for categorical excludes).
 */
export function queryPayloadToLegacyFilters(
  payload: QueryPayload
): CommonFollowersFilters {
  const filters: CommonFollowersFilters = {};
  flattenGroup(payload.filters, filters);
  return filters;
}

function flattenGroup(
  group: FilterGroup,
  out: CommonFollowersFilters
): void {
  for (const rule of group.filters) {
    applyRuleToLegacy(rule, out);
  }
  for (const sub of group.groups) {
    flattenGroup(sub, out);
  }
}

function applyRuleToLegacy(
  rule: FilterRule,
  out: CommonFollowersFilters
): void {
  const field = FIELD_BY_ID[rule.fieldId];
  if (!field) return;

  switch (rule.kind) {
    case "categorical":
      applyCategoricalToLegacy(rule, field, out);
      break;
    case "numeric":
      applyNumericToLegacy(rule, field, out);
      break;
    case "text":
      applyTextToLegacy(rule, field, out);
      break;
    case "trend":
      // Trend rules don't have a legacy API equivalent yet
      break;
  }
}

function applyCategoricalToLegacy(
  rule: CategoricalFilterRule,
  field: { id: string; apiIncludeKey?: string; apiExcludeKey?: string; hasMatchMode?: boolean },
  out: CommonFollowersFilters
): void {
  const csv = rule.values.join(",");
  if (!csv) return;

  // Special handling for tags (match mode support)
  if (field.id === "tags") {
    if (rule.operator === "includes_all") {
      out.tags_all = mergeCsv(out.tags_all, csv);
      delete out.tags;
    } else if (rule.operator === "excludes_any") {
      out.tags_none = mergeCsv(out.tags_none, csv);
    } else {
      out.tags = mergeCsv(out.tags, csv);
      delete out.tags_all;
    }
    return;
  }

  if (rule.operator === "excludes_any" && field.apiExcludeKey) {
    const key = field.apiExcludeKey as keyof CommonFollowersFilters;
    out[key] = mergeCsv(out[key], csv);
  } else if (field.apiIncludeKey) {
    const key = field.apiIncludeKey as keyof CommonFollowersFilters;
    out[key] = mergeCsv(out[key], csv);
  }
}

function applyNumericToLegacy(
  rule: NumericFilterRule,
  field: { apiMinKey?: string; apiMaxKey?: string },
  out: CommonFollowersFilters
): void {
  if (!field.apiMinKey || !field.apiMaxKey) return;
  const minKey = field.apiMinKey as keyof CommonFollowersFilters;
  const maxKey = field.apiMaxKey as keyof CommonFollowersFilters;

  switch (rule.operator) {
    case "eq":
      if (rule.value != null) {
        out[minKey] = String(rule.value);
        out[maxKey] = String(rule.value);
      }
      break;
    case "gte":
      if (rule.value != null) out[minKey] = String(rule.value);
      break;
    case "lte":
      if (rule.value != null) out[maxKey] = String(rule.value);
      break;
    case "between":
      if (rule.value != null) out[minKey] = String(rule.value);
      if (rule.valueMax != null) out[maxKey] = String(rule.valueMax);
      break;
  }
}

function applyTextToLegacy(
  rule: TextFilterRule,
  field: { apiTextKey?: string },
  out: CommonFollowersFilters
): void {
  if (!field.apiTextKey) return;
  const key = field.apiTextKey as keyof CommonFollowersFilters;
  out[key] = rule.value;
}

// ---------------------------------------------------------------------------
// CommonFollowersFilters → QueryPayload (for loading saved filters)
// ---------------------------------------------------------------------------

/**
 * Convert legacy CommonFollowersFilters into a QueryPayload.
 * Creates a flat AND group with one rule per active filter.
 */
export function legacyFiltersToQueryPayload(
  filters: CommonFollowersFilters,
  options?: { accountType?: QueryPayload["accountType"]; referenceAccountId?: string; sort?: SortRule; limit?: number }
): QueryPayload {
  const rules: FilterRule[] = [];

  // Categorical fields
  for (const field of Object.values(FIELD_BY_ID)) {
    if (field.kind !== "categorical") continue;

    // Tags special handling
    if (field.id === "tags") {
      const includeAll = parseCsv(filters.tags_all);
      const includeAny = parseCsv(filters.tags);
      const exclude = parseCsv(filters.tags_none);

      if (includeAll.length > 0) {
        rules.push({
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_all",
          values: includeAll,
        });
      } else if (includeAny.length > 0) {
        rules.push({
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: includeAny,
        });
      }

      if (exclude.length > 0) {
        rules.push({
          kind: "categorical",
          fieldId: "tags",
          operator: "excludes_any",
          values: exclude,
        });
      }
      continue;
    }

    if (field.apiIncludeKey) {
      const includeValues = parseCsv(filters[field.apiIncludeKey as keyof CommonFollowersFilters]);
      if (includeValues.length > 0) {
        rules.push({
          kind: "categorical",
          fieldId: field.id,
          operator: "includes_any",
          values: includeValues,
        });
      }
    }

    if (field.apiExcludeKey) {
      const excludeValues = parseCsv(filters[field.apiExcludeKey as keyof CommonFollowersFilters]);
      if (excludeValues.length > 0) {
        rules.push({
          kind: "categorical",
          fieldId: field.id,
          operator: "excludes_any",
          values: excludeValues,
        });
      }
    }
  }

  // Numeric fields
  for (const field of Object.values(FIELD_BY_ID)) {
    if (field.kind !== "numeric" || !field.apiMinKey || !field.apiMaxKey) continue;
    const minVal = parseNumeric(filters[field.apiMinKey as keyof CommonFollowersFilters]);
    const maxVal = parseNumeric(filters[field.apiMaxKey as keyof CommonFollowersFilters]);

    if (minVal != null || maxVal != null) {
      if (minVal != null && maxVal != null && minVal === maxVal) {
        rules.push({ kind: "numeric", fieldId: field.id, operator: "eq", value: minVal });
      } else if (minVal != null && maxVal != null) {
        rules.push({ kind: "numeric", fieldId: field.id, operator: "between", value: minVal, valueMax: maxVal });
      } else if (minVal != null) {
        rules.push({ kind: "numeric", fieldId: field.id, operator: "gte", value: minVal });
      } else if (maxVal != null) {
        rules.push({ kind: "numeric", fieldId: field.id, operator: "lte", value: maxVal });
      }
    }
  }

  // Text fields
  for (const field of Object.values(FIELD_BY_ID)) {
    if (field.kind !== "text" || !field.apiTextKey) continue;
    const value = (filters[field.apiTextKey as keyof CommonFollowersFilters] ?? "").trim();
    if (value) {
      rules.push({ kind: "text", fieldId: field.id, operator: "contains", value });
    }
  }

  return {
    accountType: options?.accountType,
    referenceAccountId: options?.referenceAccountId,
    filters: {
      id: "root",
      logic: "AND",
      filters: rules,
      groups: [],
    },
    sort: options?.sort,
    limit: options?.limit,
  };
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

function parseCsv(value?: string): string[] {
  if (!value) return [];
  return [...new Set(value.split(",").map((s) => s.trim()).filter(Boolean))];
}

function mergeCsv(existing: string | undefined, incoming: string): string {
  const existingValues = parseCsv(existing);
  const incomingValues = parseCsv(incoming);
  return [...new Set([...existingValues, ...incomingValues])].join(",");
}

function parseNumeric(value?: string): number | null {
  if (!value) return null;
  const cleaned = value.trim().replace(/,/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}
