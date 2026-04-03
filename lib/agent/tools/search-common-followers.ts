import { tool } from "ai";
import { z } from "zod";
import {
  buildCommonFollowersHref,
  CF_FILTER_KEYS,
  fetchCommonFollowersPreview,
  type CommonFollowersFilterMap,
} from "@/features/agent/common-followers-pipeline";
import {
  isAgentExposedCommonFollowersBooleanField,
  isAgentExposedCommonFollowersCategoricalField,
  isAgentExposedCommonFollowersFilterKey,
  isAgentExposedCommonFollowersNumericField,
  isAgentExposedCommonFollowersTextField,
} from "@/features/agent/agent-exposed-common-followers-config";
import {
  COMMON_FOLLOWERS_BOOLEAN_FIELDS,
  COMMON_FOLLOWERS_CATEGORICAL_FIELDS,
  COMMON_FOLLOWERS_NUMERIC_FIELDS,
  COMMON_FOLLOWERS_TEXT_FIELDS,
  type CommonFollowersBooleanFilterKey,
  type CommonFollowersCategoricalFieldId,
  type CommonFollowersTextField,
} from "@/features/competitors/common-followers-filters";

const CATEGORICAL_FIELD_BY_ID = new Map(
  COMMON_FOLLOWERS_CATEGORICAL_FIELDS.map((field) => [field.id, field])
);

const NUMERIC_FIELD_BY_ID = new Map(
  COMMON_FOLLOWERS_NUMERIC_FIELDS.map((field) => [field.id, field])
);

const BOOLEAN_FIELD_BY_ID = new Map(
  COMMON_FOLLOWERS_BOOLEAN_FIELDS.map((field) => [field.id, field])
);

const TEXT_FIELD_BY_ID = new Map(
  COMMON_FOLLOWERS_TEXT_FIELDS.map((field) => [field.id, field])
);

const commonFollowersCategoricalFieldIdSchema = z
  .string()
  .refine(isAgentExposedCommonFollowersCategoricalField, "Unsupported common-followers categorical field");

const commonFollowersNumericFieldIdSchema = z
  .string()
  .refine(isAgentExposedCommonFollowersNumericField, "Unsupported common-followers numeric field");

const commonFollowersBooleanFieldIdSchema = z
  .string()
  .refine(isAgentExposedCommonFollowersBooleanField, "Unsupported common-followers boolean field");

const commonFollowersTextFieldIdSchema = z
  .string()
  .refine(isAgentExposedCommonFollowersTextField, "Unsupported common-followers text field");

const commonFollowersFilterRuleSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("categorical"),
    fieldId: commonFollowersCategoricalFieldIdSchema,
    operator: z.enum(["includes_any", "includes_all", "excludes_any"]),
    values: z.array(z.string().min(1)).min(1).max(12),
  }),
  z.object({
    kind: z.literal("numeric"),
    fieldId: commonFollowersNumericFieldIdSchema,
    operator: z.enum(["eq", "gte", "lte", "between"]),
    value: z.number().optional(),
    valueMax: z.number().optional(),
  }),
  z.object({
    kind: z.literal("text"),
    fieldId: commonFollowersTextFieldIdSchema,
    operator: z.enum(["contains", "equals"]),
    value: z.string().min(1),
  }),
  z.object({
    kind: z.literal("boolean"),
    fieldId: commonFollowersBooleanFieldIdSchema,
    operator: z.enum(["eq", "equals"]),
    value: z.union([z.boolean(), z.string(), z.number()]),
  }),
]);

function coerceFilterValue(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : null;
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  if (Array.isArray(value)) {
    const parts = value
      .map((item) => coerceFilterValue(item))
      .filter((item): item is string => item !== null);
    return parts.length > 0 ? parts.join(",") : null;
  }

  return null;
}

function getCategoricalFilterKey(
  fieldId: string,
  operator: "includes_any" | "includes_all" | "excludes_any",
  valueCount: number
) {
  const field = CATEGORICAL_FIELD_BY_ID.get(fieldId as CommonFollowersCategoricalFieldId);
  if (!field) return null;

  if (operator === "includes_any") {
    return field.includeKey;
  }

  if (operator === "includes_all") {
    if (field.allKey) return field.allKey;
    return valueCount === 1 ? field.includeKey : null;
  }

  return field.excludeKey ?? null;
}

function normalizeCommonFollowersFilters(
  filters: unknown
): CommonFollowersFilterMap {
  if (!filters) return {};

  if (Array.isArray(filters)) {
    const parsedRules = z.array(commonFollowersFilterRuleSchema).safeParse(filters);
    if (!parsedRules.success) {
      return {};
    }

    const normalized: CommonFollowersFilterMap = {};

    for (const rule of parsedRules.data) {
      if (rule.kind === "categorical") {
        const key = getCategoricalFilterKey(
          rule.fieldId,
          rule.operator,
          rule.values.length
        );
        if (!key) continue;

        const value = coerceFilterValue(rule.values);
        if (value) {
          normalized[key] = value;
        }
        continue;
      }

      if (rule.kind === "numeric") {
        const field = NUMERIC_FIELD_BY_ID.get(rule.fieldId);
        if (!field) continue;

        if (rule.operator === "eq") {
          const value = coerceFilterValue(rule.value);
          if (value) {
            normalized[field.minKey] = value;
          }
          if (value) {
            normalized[field.maxKey] = value;
          }
          continue;
        }

        if (rule.operator === "gte") {
          const value = coerceFilterValue(rule.value);
          if (value) {
            normalized[field.minKey] = value;
          }
          continue;
        }

        if (rule.operator === "lte") {
          const value = coerceFilterValue(rule.value);
          if (value) {
            normalized[field.maxKey] = value;
          }
          continue;
        }

        if (rule.operator === "between") {
          const lowerValue = coerceFilterValue(rule.value);
          const upperValue = coerceFilterValue(rule.valueMax);
          if (lowerValue) {
            normalized[field.minKey] = lowerValue;
          }
          if (upperValue) {
            normalized[field.maxKey] = upperValue;
          }
        }
        continue;
      }

      if (rule.kind === "text") {
        const field = TEXT_FIELD_BY_ID.get(rule.fieldId as CommonFollowersTextField["id"]);
        const value = coerceFilterValue(rule.value);
        if (field && value) {
          normalized[field.key] = value;
        }
        continue;
      }

      const field = BOOLEAN_FIELD_BY_ID.get(rule.fieldId as CommonFollowersBooleanFilterKey);
      const value = coerceFilterValue(rule.value);
      if (field && value) {
        normalized[field.key] = value;
      }
    }

    return normalized;
  }

  if (typeof filters !== "object") {
    return {};
  }

  const normalized: CommonFollowersFilterMap = {};
  for (const [key, rawValue] of Object.entries(filters)) {
    if (!isAgentExposedCommonFollowersFilterKey(key)) continue;

    const value = coerceFilterValue(rawValue);
    if (value) {
      normalized[key] = value;
    }
  }

  return normalized;
}

export function createSearchCommonFollowersTool(authHeader: string | null) {
  return tool({
    description:
      "Analyze follower overlap for a specific watchlist. Use when the user mentions a watchlist by name AND asks about followers, overlap, who follows certain accounts, or wants to include/exclude followed handles. Requires the watchlist's short_id.",
    inputSchema: z.object({
      watchlist_short_id: z
        .string()
        .describe("The short_id of the watchlist to analyze"),
      watchlist_name: z
        .string()
        .optional()
        .describe("Human-readable name of the watchlist"),
      summary: z
        .string()
        .describe("Short summary of the search"),
      assumptions: z
        .array(z.string())
        .default([])
        .describe("Assumptions made"),
      filters: z
        .union([
          z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.array(z.union([z.string(), z.number(), z.boolean()]))])),
          z.array(commonFollowersFilterRuleSchema),
        ])
        .default({})
        .describe(
          `Optional filters. Supports either a flat key/value map or an array of filter rules. Supported keys: ${CF_FILTER_KEYS.join(", ")}.`
        ),
    }),
    execute: async ({
      watchlist_short_id,
      watchlist_name,
      summary,
      assumptions,
      filters,
    }) => {
      try {
        const validFilters = normalizeCommonFollowersFilters(filters);

        const filterLabels = Object.entries(validFilters)
          .filter(([, v]) => v)
          .map(([k, v]) => `${k}: ${v}`);

        const preview = await fetchCommonFollowersPreview(
          watchlist_short_id,
          validFilters,
          authHeader
        );

        return {
          success: true,
          search: {
            source: "common_followers" as const,
            watchlistShortId: watchlist_short_id,
            sourceName: watchlist_name || watchlist_short_id,
            sourceId: watchlist_short_id,
            summary,
            assumptions,
            href: buildCommonFollowersHref(watchlist_short_id, validFilters),
            filterLabels,
            commonFollowersFilters: validFilters,
            preview,
          },
        };
      } catch (error) {
        console.error("searchCommonFollowers tool error:", error);
        return {
          success: false,
          error: "Something went wrong while searching common followers. Please try again.",
          search: null,
        };
      }
    },
  });
}
