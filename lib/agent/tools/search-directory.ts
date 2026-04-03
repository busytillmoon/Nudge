import { tool } from "ai";
import { z } from "zod";
import {
  collectAssistantRuleIssues,
  crossFieldCorrectGeneratedRules,
  describeAssistantRuleIssues,
  normalizeGeneratedRules,
  recoverRuleFromMalformedOutput,
  buildQueryPayload,
  buildFilterLabels,
  fetchDirectoryPreview,
  normalizeAssistantCatalog,
  type AssistantFilterRule,
  type DirectorySearchObject,
} from "@/features/agent/directory-pipeline";
import {
  buildDirectoryAssistantHref,
} from "@/features/directory/assistant/shared";
import { FIELD_BY_ID, queryPayloadToLegacyFilters, validateQueryPayload } from "@/features/directory/query-engine";
import { isAgentExposedDirectoryField } from "@/features/agent/agent-exposed-directory-config";
import type { DirectoryFilterParams } from "@/features/directory/types";
import type {
  AskAISearchResult,
  DirectoryAssistantCatalog,
} from "@/features/agent/shared";

type RelaxationCandidate = {
  rules: AssistantFilterRule[];
  droppedLabel: string;
};

function buildRelaxationCandidates(
  rules: AssistantFilterRule[]
): RelaxationCandidate[] {
  const candidates: RelaxationCandidate[] = [];
  const removable = rules
    .map((rule, index) => ({ rule, index }))
    .filter(
      (
        item
      ): item is {
        rule: Extract<AssistantFilterRule, { kind: "categorical" }>;
        index: number;
      } => item.rule.kind === "categorical"
    )
    .sort((left, right) => {
      const leftIsEntity = left.rule.fieldId === "entity_type" ? 1 : 0;
      const rightIsEntity = right.rule.fieldId === "entity_type" ? 1 : 0;
      return leftIsEntity - rightIsEntity;
    });

  const seen = new Set<string>();

  for (const removableRule of removable) {
    const nextRules = rules.filter((_, index) => index !== removableRule.index);
    if (nextRules.length === 0) continue;

    const signature = JSON.stringify(nextRules);
    if (seen.has(signature)) continue;
    seen.add(signature);

    const field = FIELD_BY_ID[removableRule.rule.fieldId];
    const valuesPreview = removableRule.rule.values
      .slice(0, 2)
      .join(", ");
    const droppedLabel = valuesPreview
      ? `${field?.label ?? removableRule.rule.fieldId} (${valuesPreview})`
      : field?.label ?? removableRule.rule.fieldId;

    candidates.push({ rules: nextRules, droppedLabel });
  }

  return candidates;
}

// ---------------------------------------------------------------------------
// Loose filter schema — accepts whatever the LLM sends, then we normalise
// in execute() using the existing recoverRuleFromMalformedOutput pipeline.
// The strict z.discriminatedUnion schema was causing validation failures
// because the JSON schema sent to the model confused it (field names,
// value types, etc.).
// ---------------------------------------------------------------------------

const looseFilterSchema = z.object({
  kind: z
    .enum(["categorical", "numeric", "text"])
    .optional()
    .describe("Filter type: categorical, numeric, or text"),
  fieldId: z
    .string()
    .optional()
    .describe("Field to filter on (e.g. tags, followers, location, entity_type)"),
  field: z
    .string()
    .optional()
    .describe("Alias for fieldId"),
  operator: z
    .string()
    .optional()
    .describe("Operator (includes_any, gte, lte, contains, etc.)"),
  values: z
    .array(z.string())
    .optional()
    .describe("Values for categorical filters (e.g. [\"vc\", \"founder\"])"),
  value: z
    .union([z.string(), z.number()])
    .optional()
    .describe("Single value for numeric/text filters, or comma-separated string for categorical"),
  valueMax: z
    .number()
    .optional()
    .describe("Upper bound for numeric 'between' operator"),
});

function collectUnsupportedRawFieldIssues(
  filters: Array<z.infer<typeof looseFilterSchema>>
) {
  const unsupportedFieldIds = filters
    .map((filter) => {
      const fieldId = filter.fieldId ?? filter.field;
      return typeof fieldId === "string" ? fieldId.trim() : "";
    })
    .filter(Boolean)
    .filter(
      (fieldId) =>
        !FIELD_BY_ID[fieldId] || !isAgentExposedDirectoryField(fieldId)
    );

  return [...new Set(unsupportedFieldIds)].map((fieldId) => ({
    code: "unsupported_field" as const,
    fieldId,
  }));
}

export function createSearchDirectoryTool(
  authHeader: string | null,
  availableOptions: DirectoryAssistantCatalog
) {
  return tool({
    description:
      "Search the Dopamyn directory for accounts matching filters. Use when the user wants to find people, projects, VCs, traders, KOLs, or any accounts by tags, profession, location, events, follower counts, quality score, etc. This is the default tool for general account discovery.",
    inputSchema: z.object({
      summary: z
        .string()
        .describe("Short human-readable summary of what we're searching for"),
      assumptions: z
        .array(z.string())
        .default([])
        .describe("Assumptions made when interpreting the query"),
      filters: z
        .array(looseFilterSchema)
        .default([])
        .describe("Directory filter rules to apply"),
    }),
    execute: async ({ summary, filters }) => {
      try {
        const catalog = normalizeAssistantCatalog(availableOptions);
        const buildSearchFromRules = async (rules: AssistantFilterRule[]) => {
          const queryPayload = buildQueryPayload(rules);
          const validation = validateQueryPayload(queryPayload);

          if (!validation.valid) {
            return null;
          }

          const legacyFilters = queryPayloadToLegacyFilters(
            queryPayload
          ) as DirectoryFilterParams;
          const href = buildDirectoryAssistantHref(legacyFilters);
          const preview = await fetchDirectoryPreview(legacyFilters, authHeader);

          return {
            queryPayload,
            legacyFilters,
            href,
            preview,
          };
        };

        // Step 1: Recover strict typed rules from loose LLM output.
        // recoverRuleFromMalformedOutput handles field→fieldId, value→values,
        // field aliases, operator defaults — all the common LLM mistakes.
        const recoveredRules = filters
          .map((f) => recoverRuleFromMalformedOutput(f))
          .filter(
            (rule): rule is DirectorySearchObject["filters"][number] =>
              Boolean(rule)
          );

        const correctedRules = crossFieldCorrectGeneratedRules(
          recoveredRules,
          catalog
        );

        const ruleIssues = [
          ...collectUnsupportedRawFieldIssues(filters),
          ...collectAssistantRuleIssues(correctedRules, catalog),
        ];

        if (ruleIssues.length > 0) {
          return {
            success: false,
            message: describeAssistantRuleIssues(ruleIssues),
            search: null,
          };
        }

        const normalizedRules = normalizeGeneratedRules(
          correctedRules,
          catalog
        );

        if (normalizedRules.length === 0) {
          return {
            success: false,
            message:
              "Couldn't map the request to supported directory filters. Try naming specific tags, locations, narratives, events, or numeric thresholds.",
            search: null,
          };
        }

        const initial = await buildSearchFromRules(normalizedRules);
        if (!initial) {
          return {
            success: false,
            message:
              "The filter set was invalid. Try being more specific about what you're looking for.",
            search: null,
          };
        }

        let resolved = initial;
        const resolvedAssumptions: string[] = [];

        // If the strict filter set returns no matches, relax one categorical
        // filter at a time so the user doesn't get stuck with a 0-result dead end.
        if (resolved.preview && resolved.preview.totalCount === 0) {
          for (const candidate of buildRelaxationCandidates(normalizedRules)) {
            const attempted = await buildSearchFromRules(candidate.rules);
            if (!attempted) continue;
            if ((attempted.preview?.totalCount ?? 0) > 0) {
              resolved = attempted;
              resolvedAssumptions.push(
                `Broadened the search by removing ${candidate.droppedLabel} after the initial filter set returned 0 accounts.`
              );
              break;
            }
          }
        }

        const search: AskAISearchResult = {
          source: "directory",
          summary,
          assumptions: resolvedAssumptions,
          href: resolved.href,
          filters: resolved.legacyFilters,
          queryPayload: resolved.queryPayload,
          filterLabels: buildFilterLabels(
            resolved.queryPayload.filters.filters as AssistantFilterRule[],
            catalog
          ),
          preview: resolved.preview,
        };

        return { success: true, search };
      } catch (error) {
        console.error("searchDirectory tool error:", error);
        return {
          success: false,
          message:
            "Something went wrong while searching the directory. Please try again.",
          search: null,
        };
      }
    },
  });
}
