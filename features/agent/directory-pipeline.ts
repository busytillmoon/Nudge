/**
 * Directory AI pipeline — extracted from app/api/directory/chat-filter/route.ts
 * so the live agent and directory search flows can share the same
 * normalisation, schema, fallback and preview logic.
 */

import { z } from "zod";
import {
  buildDirectoryApiSearchParams,
  buildDirectoryAssistantHref,
} from "@/features/directory/assistant/shared";
import {
  FIELD_BY_ID,
  FIELD_REGISTRY,
  isFieldAvailable,
  queryPayloadToLegacyFilters,
  validateQueryPayload,
} from "@/features/directory/query-engine";
import type {
  CategoricalFilterRule,
  NumericFilterRule,
  QueryPayload,
  TextFilterRule,
} from "@/features/directory/query-engine";
import type {
  DirectoryFilterParams,
  DirectoryProfilesResponse,
} from "@/features/directory/types";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import {
  isAgentExposedDirectoryField,
  requiresAgentExposedDirectoryCatalog,
} from "./agent-exposed-directory-config";
import { withStaticAssistantCatalog } from "./catalog";
import type {
  AskAIPreviewItem,
  DirectoryAssistantCatalog,
  AskAISearchResult,
  DirectorySearchResult,
} from "./shared";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CREDBUZZ_API_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "http://localhost:8000";

export const SUPPORTED_FIELDS = FIELD_REGISTRY.filter(
  (field) =>
    !field.requiresReferenceAccount &&
    isAgentExposedDirectoryField(field.id)
);
export const SUPPORTED_CATEGORICAL_FIELD_IDS = SUPPORTED_FIELDS.filter(
  (field) => field.kind === "categorical"
).map((field) => field.id);
export const SUPPORTED_NUMERIC_FIELD_IDS = SUPPORTED_FIELDS.filter(
  (field) => field.kind === "numeric"
).map((field) => field.id);
export const SUPPORTED_TEXT_FIELD_IDS = SUPPORTED_FIELDS.filter(
  (field) => field.kind === "text"
).map((field) => field.id);

const CATEGORICAL_OPERATORS = [
  "includes_any",
  "includes_all",
  "excludes_any",
] as const;
const NUMERIC_OPERATORS = ["eq", "gte", "lte", "between"] as const;
const TEXT_OPERATORS = ["contains", "equals"] as const;

export const FIELD_VALUE_ALIASES: Record<string, Record<string, string>> = {
  tags: {
    vcs: "vc",
    investor: "vc",
    investors: "vc",
    trader: "traders",
    traders: "traders",
    creators: "kol",
    creator: "kol",
    kols: "kol",
    projects: "project",
    project: "project",
    "service providers": "project_member",
    "service provider": "project_member",
  },
  entity_type: {
    person: "person",
    people: "person",
    creator: "person",
    creators: "person",
    individual: "person",
    company: "organization",
    companies: "organization",
    project: "organization",
    projects: "organization",
    organization: "organization",
    organizations: "organization",
  },
  tge_status: {
    launched: "launched",
    live: "launched",
    "pre tge": "not_launched",
    "pre-tge": "not_launched",
    unlaunched: "not_launched",
    "not launched": "not_launched",
  },
  location: {
    us: "united states",
    usa: "united states",
    "united states of america": "united states",
    uk: "united kingdom",
    uae: "united arab emirates",
  },
};

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

function toEnumValues(
  values: string[],
  fallback: string
): [string, ...string[]] {
  if (values.length === 0) return [fallback];
  return values as [string, ...string[]];
}

export const categoricalRuleSchema = z.object({
  kind: z.literal("categorical"),
  fieldId: z.enum(toEnumValues(SUPPORTED_CATEGORICAL_FIELD_IDS, "tags")),
  operator: z.enum(CATEGORICAL_OPERATORS),
  values: z.array(z.string().min(1)).min(1).max(12),
});

export const numericRuleSchema = z.object({
  kind: z.literal("numeric"),
  fieldId: z.enum(
    toEnumValues(SUPPORTED_NUMERIC_FIELD_IDS, "quality_score")
  ),
  operator: z.enum(NUMERIC_OPERATORS),
  value: z.number().optional(),
  valueMax: z.number().optional(),
});

export const textRuleSchema = z.object({
  kind: z.literal("text"),
  fieldId: z.enum(toEnumValues(SUPPORTED_TEXT_FIELD_IDS, "handle")),
  operator: z.enum(TEXT_OPERATORS),
  value: z.string().min(1).max(120),
});

export const directorySearchSchema = z.object({
  summary: z.string().min(1).max(240),
  assumptions: z.array(z.string().min(1).max(140)).max(5).default([]),
  filters: z
    .array(
      z.discriminatedUnion("kind", [
        categoricalRuleSchema,
        numericRuleSchema,
        textRuleSchema,
      ])
    )
    .max(12)
    .default([]),
});

export type AssistantFilterRule =
  | CategoricalFilterRule
  | NumericFilterRule
  | TextFilterRule;
export type DirectorySearchObject = z.infer<typeof directorySearchSchema>;

type AssistantRuleIssueCode =
  | "unsupported_field"
  | "catalog_unavailable"
  | "unsupported_value";

export type AssistantRuleIssue = {
  code: AssistantRuleIssueCode;
  fieldId: string;
  values?: string[];
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_/.-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseNumberWithMagnitude(value: string): number | null {
  const match = value
    .trim()
    .toLowerCase()
    .match(/^([0-9][0-9,]*(?:\.[0-9]+)?)([kmb])?$/);
  if (!match) return null;

  const base = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;

  const multiplier =
    match[2] === "k"
      ? 1_000
      : match[2] === "m"
        ? 1_000_000
        : match[2] === "b"
          ? 1_000_000_000
          : 1;

  return Math.round(base * multiplier);
}

export function hasPhrase(query: string, phrase: string) {
  const needle = normalizeText(phrase);
  if (!needle) return false;
  return ` ${query} `.includes(` ${needle} `);
}

export function findOptionMatches(
  query: string,
  fieldId: string,
  availableOptions: DirectoryAssistantCatalog,
  maxMatches = 3
): string[] {
  const options = availableOptions[fieldId] ?? [];
  const matches: string[] = [];

  for (const option of options) {
    if (matches.length >= maxMatches) break;
    const optionValue = normalizeText(option.value);
    const optionLabel = normalizeText(option.label);
    if (!optionValue && !optionLabel) continue;
    if (
      (optionValue && hasPhrase(query, optionValue)) ||
      (optionLabel && hasPhrase(query, optionLabel))
    ) {
      matches.push(option.value);
    }
  }

  return [...new Set(matches)];
}

export function normalizeAssistantCatalog(
  availableOptions: DirectoryAssistantCatalog
): DirectoryAssistantCatalog {
  return withStaticAssistantCatalog(availableOptions);
}

export function crossFieldCorrectGeneratedRules(
  rules: DirectorySearchObject["filters"],
  availableOptions: DirectoryAssistantCatalog
): DirectorySearchObject["filters"] {
  const catalog = normalizeAssistantCatalog(availableOptions);
  const output: DirectorySearchObject["filters"] = [];
  const movedValues = new Map<string, string[]>();
  const categoricalFieldIds = SUPPORTED_CATEGORICAL_FIELD_IDS.filter((fieldId) =>
    isAgentExposedDirectoryField(fieldId)
  );

  for (const rule of rules) {
    if (rule.kind !== "categorical") {
      output.push(rule);
      continue;
    }

    const correctValues: string[] = [];

    for (const value of rule.values) {
      const currentFieldValue = resolveCategoricalValue(
        rule.fieldId,
        value,
        catalog,
        false
      );

      if (currentFieldValue) {
        correctValues.push(currentFieldValue);
        continue;
      }

      const relocationTarget = categoricalFieldIds.find((fieldId) => {
        if (fieldId === rule.fieldId) return false;
        return Boolean(resolveCategoricalValue(fieldId, value, catalog, false));
      });

      if (!relocationTarget) {
        correctValues.push(value);
        continue;
      }

      const relocatedValue = resolveCategoricalValue(
        relocationTarget,
        value,
        catalog,
        false
      );

      if (!relocatedValue) continue;
      if (!movedValues.has(relocationTarget)) {
        movedValues.set(relocationTarget, []);
      }
      movedValues.get(relocationTarget)!.push(relocatedValue);
    }

    if (correctValues.length > 0) {
      output.push({
        ...rule,
        values: [...new Set(correctValues)],
      });
    }
  }

  for (const [fieldId, values] of movedValues) {
    const existing = output.find(
      (rule) => rule.kind === "categorical" && rule.fieldId === fieldId
    );

    if (existing && existing.kind === "categorical") {
      existing.values = [...new Set([...existing.values, ...values])];
      continue;
    }

    output.push({
      kind: "categorical",
      fieldId: fieldId as DirectorySearchObject["filters"][number]["fieldId"],
      operator: "includes_any",
      values: [...new Set(values)],
    });
  }

  return output;
}

export function collectAssistantRuleIssues(
  rules: DirectorySearchObject["filters"],
  availableOptions: DirectoryAssistantCatalog
): AssistantRuleIssue[] {
  const catalog = normalizeAssistantCatalog(availableOptions);
  const issues: AssistantRuleIssue[] = [];

  for (const rule of rules) {
    if (!isAgentExposedDirectoryField(rule.fieldId)) {
      issues.push({
        code: "unsupported_field",
        fieldId: rule.fieldId,
      });
      continue;
    }

    if (rule.kind !== "categorical") continue;

    const fieldOptions = catalog[rule.fieldId] ?? [];
    if (
      requiresAgentExposedDirectoryCatalog(rule.fieldId) &&
      fieldOptions.length === 0
    ) {
      issues.push({
        code: "catalog_unavailable",
        fieldId: rule.fieldId,
      });
      continue;
    }

    const unsupportedValues = rule.values.filter(
      (value) =>
        !resolveCategoricalValue(rule.fieldId, value, catalog, false)
    );

    if (unsupportedValues.length > 0) {
      issues.push({
        code: "unsupported_value",
        fieldId: rule.fieldId,
        values: [...new Set(unsupportedValues)],
      });
    }
  }

  return issues.filter(
    (candidate, index, values) =>
      values.findIndex(
        (value) =>
          value.code === candidate.code &&
          value.fieldId === candidate.fieldId &&
          JSON.stringify(value.values ?? []) ===
            JSON.stringify(candidate.values ?? [])
      ) === index
  );
}

export function describeAssistantRuleIssues(
  issues: AssistantRuleIssue[]
): string {
  if (issues.length === 0) return "";

  const unsupportedField = issues.find(
    (issue) => issue.code === "unsupported_field"
  );
  if (unsupportedField) {
    const fieldLabel = FIELD_BY_ID[unsupportedField.fieldId]?.label ?? unsupportedField.fieldId;
    return `${fieldLabel} is not enabled for assistant-driven directory search right now.`;
  }

  const catalogUnavailable = issues.find(
    (issue) => issue.code === "catalog_unavailable"
  );
  if (catalogUnavailable) {
    const fieldLabel =
      FIELD_BY_ID[catalogUnavailable.fieldId]?.label ?? catalogUnavailable.fieldId;
    return `${fieldLabel} filtering is temporarily unavailable because its option catalog has not loaded yet.`;
  }

  const unsupportedValues = issues
    .filter((issue) => issue.code === "unsupported_value")
    .flatMap((issue) =>
      (issue.values ?? []).map((value) => {
        const fieldLabel = FIELD_BY_ID[issue.fieldId]?.label ?? issue.fieldId;
        return `${fieldLabel} (${value})`;
      })
    )
    .slice(0, 3);

  if (unsupportedValues.length > 0) {
    return `Couldn't use unsupported filter values from the current catalog: ${unsupportedValues.join(", ")}.`;
  }

  return "The generated directory filters were not supported.";
}

// ---------------------------------------------------------------------------
// Fallback parser
// ---------------------------------------------------------------------------

export function buildFallbackSearchObject(
  query: string,
  availableOptions: DirectoryAssistantCatalog
): DirectorySearchObject {
  const normalized = normalizeText(query);
  const filters: DirectorySearchObject["filters"] = [];
  const assumptions: string[] = [
    "Used a fallback parser because the AI model request was unavailable.",
  ];

  const includeCategorical = (fieldId: string, values: string[]) => {
    if (!SUPPORTED_CATEGORICAL_FIELD_IDS.includes(fieldId)) return;
    if (values.length === 0) return;
    filters.push({
      kind: "categorical",
      fieldId: fieldId as DirectorySearchObject["filters"][number]["fieldId"],
      operator: "includes_any",
      values,
    } as Extract<
      DirectorySearchObject["filters"][number],
      { kind: "categorical" }
    >);
  };

  if (
    hasPhrase(normalized, "potential customers") ||
    hasPhrase(normalized, "potential customer") ||
    hasPhrase(normalized, "customers") ||
    hasPhrase(normalized, "buyers")
  ) {
    includeCategorical("entity_type", ["organization"]);
    assumptions.push("Interpreted potential customers as organizations.");
  }

  if (
    hasPhrase(normalized, "creator") ||
    hasPhrase(normalized, "creators") ||
    hasPhrase(normalized, "person") ||
    hasPhrase(normalized, "people") ||
    hasPhrase(normalized, "kol") ||
    hasPhrase(normalized, "kols")
  ) {
    includeCategorical("entity_type", ["person"]);
  }

  if (
    hasPhrase(normalized, "company") ||
    hasPhrase(normalized, "companies") ||
    hasPhrase(normalized, "project") ||
    hasPhrase(normalized, "projects") ||
    hasPhrase(normalized, "protocol") ||
    hasPhrase(normalized, "protocols")
  ) {
    includeCategorical("entity_type", ["organization"]);
  }

  if (
    hasPhrase(normalized, "vc") ||
    hasPhrase(normalized, "vcs") ||
    hasPhrase(normalized, "investor")
  ) {
    includeCategorical("tags", ["vc"]);
  }

  if (
    hasPhrase(normalized, "trader") ||
    hasPhrase(normalized, "traders")
  ) {
    includeCategorical("tags", ["traders"]);
  }

  if (
    hasPhrase(normalized, "service provider") ||
    hasPhrase(normalized, "agency")
  ) {
    includeCategorical("tags", ["project_member"]);
  }

  if (
    hasPhrase(normalized, "us") ||
    hasPhrase(normalized, "usa") ||
    hasPhrase(normalized, "united states")
  ) {
    includeCategorical("location", ["united states"]);
  }

  const followersPatterns = [
    /followers?\s*(?:over|above|greater than|>|at least|minimum|min)\s*([0-9][0-9,]*(?:\.[0-9]+)?\s*[kmb]?)/i,
    /([0-9][0-9,]*(?:\.[0-9]+)?\s*[kmb]?)\s*\+?\s*followers?/i,
  ];

  for (const pattern of followersPatterns) {
    const match = query.match(pattern);
    const parsed = parseNumberWithMagnitude(
      (match?.[1] ?? "").replace(/\s+/g, "")
    );
    if (parsed != null) {
      filters.push({
        kind: "numeric",
        fieldId: "followers",
        operator: "gte",
        value: parsed,
      });
      break;
    }
  }

  const qualityPatterns = [
    /quality(?:\s*score)?\s*(?:over|above|greater than|>|at least|minimum|min)\s*([0-9][0-9,]*)/i,
  ];
  for (const pattern of qualityPatterns) {
    const match = query.match(pattern);
    const parsed = parseNumberWithMagnitude(
      (match?.[1] ?? "").replace(/\s+/g, "")
    );
    if (parsed != null) {
      filters.push({
        kind: "numeric",
        fieldId: "quality_score",
        operator: "gte",
        value: parsed,
      });
      break;
    }
  }

  const scorePatterns = [
    /dope(?:\s*score)?\s*(?:over|above|greater than|>|at least|minimum|min)\s*([0-9][0-9,]*)/i,
    /score\s*(?:over|above|greater than|>|at least|minimum|min)\s*([0-9][0-9,]*)/i,
  ];
  for (const pattern of scorePatterns) {
    const match = query.match(pattern);
    const parsed = parseNumberWithMagnitude(
      (match?.[1] ?? "").replace(/\s+/g, "")
    );
    if (parsed != null) {
      filters.push({
        kind: "numeric",
        fieldId: "score",
        operator: "gte",
        value: parsed,
      });
      break;
    }
  }

  includeCategorical(
    "tags",
    findOptionMatches(normalized, "tags", availableOptions)
  );
  includeCategorical(
    "profession",
    findOptionMatches(normalized, "profession", availableOptions)
  );
  includeCategorical(
    "project",
    findOptionMatches(normalized, "project", availableOptions)
  );
  includeCategorical(
    "narrative",
    findOptionMatches(normalized, "narrative", availableOptions)
  );
  includeCategorical(
    "asset_class",
    findOptionMatches(normalized, "asset_class", availableOptions)
  );
  includeCategorical(
    "location",
    findOptionMatches(normalized, "location", availableOptions)
  );

  if (
    hasPhrase(normalized, "going to") ||
    hasPhrase(normalized, "attending") ||
    hasPhrase(normalized, "at event")
  ) {
    const eventMatches = findOptionMatches(
      normalized,
      "event",
      availableOptions,
      2
    );
    const megaEventMatches = findOptionMatches(
      normalized,
      "mega_event",
      availableOptions,
      2
    );
    includeCategorical("event", eventMatches);
    includeCategorical("mega_event", megaEventMatches);
  } else {
    includeCategorical(
      "event",
      findOptionMatches(normalized, "event", availableOptions, 1)
    );
    includeCategorical(
      "mega_event",
      findOptionMatches(normalized, "mega_event", availableOptions, 1)
    );
  }

  const uniqueFilters: DirectorySearchObject["filters"] = [];
  const seen = new Set<string>();
  for (const filter of filters) {
    const key = JSON.stringify(filter);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueFilters.push(filter);
  }

  return {
    summary:
      uniqueFilters.length > 0
        ? `Parsed your request into ${uniqueFilters.length} directory filter${
            uniqueFilters.length === 1 ? "" : "s"
          }.`
        : "I could not confidently extract filters from that request.",
    assumptions,
    filters: uniqueFilters,
  };
}

// ---------------------------------------------------------------------------
// Malformed output recovery
// ---------------------------------------------------------------------------

function parseNumericUnknown(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const parsedMagnitude = parseNumberWithMagnitude(
      trimmed.replace(/\s+/g, "")
    );
    if (parsedMagnitude != null) return parsedMagnitude;
    const parsedNumber = Number(trimmed.replace(/,/g, ""));
    if (Number.isFinite(parsedNumber)) return Math.round(parsedNumber);
  }
  return undefined;
}

function parseCategoricalValuesUnknown(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return [String(value)];
  }
  return [];
}

export function recoverRuleFromMalformedOutput(
  rawRule: unknown
): DirectorySearchObject["filters"][number] | null {
  if (!isRecord(rawRule)) return null;

  const rawFieldId = rawRule["fieldId"] ?? rawRule["field"];
  if (typeof rawFieldId !== "string") return null;

  const fieldId = rawFieldId.trim();
  const field = FIELD_BY_ID[fieldId];
  if (!field || field.requiresReferenceAccount) return null;

  const rawOperator =
    typeof rawRule["operator"] === "string" ? rawRule["operator"].trim() : "";

  if (field.kind === "categorical") {
    if (!SUPPORTED_CATEGORICAL_FIELD_IDS.includes(field.id)) return null;
    const values = parseCategoricalValuesUnknown(
      rawRule["values"] ?? rawRule["value"]
    );
    if (values.length === 0) return null;

    const operator = CATEGORICAL_OPERATORS.includes(
      rawOperator as (typeof CATEGORICAL_OPERATORS)[number]
    )
      ? (rawOperator as (typeof CATEGORICAL_OPERATORS)[number])
      : "includes_any";

    return {
      kind: "categorical",
      fieldId:
        field.id as DirectorySearchObject["filters"][number]["fieldId"],
      operator,
      values,
    };
  }

  if (field.kind === "numeric") {
    if (!SUPPORTED_NUMERIC_FIELD_IDS.includes(field.id)) return null;

    const operator = NUMERIC_OPERATORS.includes(
      rawOperator as (typeof NUMERIC_OPERATORS)[number]
    )
      ? (rawOperator as (typeof NUMERIC_OPERATORS)[number])
      : "gte";
    const value = parseNumericUnknown(rawRule["value"]);
    const valueMax = parseNumericUnknown(
      rawRule["valueMax"] ?? rawRule["max"]
    );

    if (operator === "between") {
      if (value == null || valueMax == null) return null;
      return {
        kind: "numeric",
        fieldId:
          field.id as DirectorySearchObject["filters"][number]["fieldId"],
        operator: "between",
        value,
        valueMax,
      };
    }

    const primary = value ?? valueMax;
    if (primary == null) return null;

    return {
      kind: "numeric",
      fieldId:
        field.id as DirectorySearchObject["filters"][number]["fieldId"],
      operator,
      value: primary,
    };
  }

  if (!SUPPORTED_TEXT_FIELD_IDS.includes(field.id)) return null;

  const operator = TEXT_OPERATORS.includes(
    rawOperator as (typeof TEXT_OPERATORS)[number]
  )
    ? (rawOperator as (typeof TEXT_OPERATORS)[number])
    : "contains";
  const rawValue = rawRule["value"] ?? rawRule["values"];
  const value =
    typeof rawValue === "string"
      ? rawValue.trim()
      : Array.isArray(rawValue)
        ? String(rawValue[0] ?? "").trim()
        : "";
  if (!value) return null;

  return {
    kind: "text",
    fieldId: field.id as DirectorySearchObject["filters"][number]["fieldId"],
    operator,
    value,
  };
}

export function recoverSearchObjectFromMalformedOutput(
  error: unknown
): DirectorySearchObject | null {
  const parseCandidate = (
    candidate: unknown
  ): DirectorySearchObject | null => {
    let parsedCandidate = candidate;

    if (typeof parsedCandidate === "string") {
      try {
        parsedCandidate = JSON.parse(parsedCandidate);
      } catch {
        return null;
      }
    }

    if (!isRecord(parsedCandidate)) return null;

    const rawFilters = Array.isArray(parsedCandidate["filters"])
      ? parsedCandidate["filters"]
      : [];
    const filters = rawFilters
      .map((rule) => recoverRuleFromMalformedOutput(rule))
      .filter(
        (rule): rule is DirectorySearchObject["filters"][number] =>
          Boolean(rule)
      )
      .slice(0, 12);

    if (filters.length === 0) return null;

    const summary =
      typeof parsedCandidate["summary"] === "string" &&
      parsedCandidate["summary"].trim().length > 0
        ? parsedCandidate["summary"].trim().slice(0, 240)
        : `Parsed your request into ${filters.length} directory filter${
            filters.length === 1 ? "" : "s"
          }.`;

    const assumptions = [
      ...(Array.isArray(parsedCandidate["assumptions"])
        ? parsedCandidate["assumptions"]
            .filter(
              (entry): entry is string => typeof entry === "string"
            )
            .map((entry) => entry.trim())
            .filter(Boolean)
            .slice(0, 4)
        : []),
      "Recovered filters from model output that did not strictly match the schema.",
    ].slice(0, 5);

    return { summary, assumptions, filters };
  };

  if (!isRecord(error)) return null;

  const cause = isRecord(error["cause"]) ? error["cause"] : null;
  const candidates: unknown[] = [
    error["value"],
    error["text"],
    cause?.["value"],
    cause?.["text"],
  ];

  for (const candidate of candidates) {
    const recovered = parseCandidate(candidate);
    if (recovered) return recovered;
  }

  return null;
}

// ---------------------------------------------------------------------------
// Error description
// ---------------------------------------------------------------------------

export function describeGenerationError(
  error: unknown,
  modelName: string
): string {
  const message =
    error instanceof Error ? error.message : String(error ?? "");
  const normalized = message.toLowerCase();

  if (
    normalized.includes("api key") ||
    normalized.includes("authentication")
  ) {
    return "AI gateway authentication failed. Set AI_GATEWAY_API_KEY (or valid provider credentials) and restart the dev server.";
  }

  if (normalized.includes("model") && normalized.includes("not")) {
    return `Model "${modelName}" is unavailable for this gateway key. Set DIRECTORY_AGENT_MODEL to a model you can access.`;
  }

  if (normalized.includes("rate limit")) {
    return "AI gateway rate-limited this request. Retry in a few seconds.";
  }

  return "AI generation failed for this request.";
}

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------

export function resolveCategoricalValue(
  fieldId: string,
  rawValue: string,
  availableOptions: DirectoryAssistantCatalog,
  allowRawFallback = true
): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const options = normalizeAssistantCatalog(availableOptions)[fieldId] ?? [];
  const normalized = normalizeText(trimmed);
  const aliasNormalized =
    FIELD_VALUE_ALIASES[fieldId]?.[normalized] ?? normalized;

  const exactMatch = options.find(
    (option) =>
      normalizeText(option.value) === aliasNormalized ||
      normalizeText(option.label) === aliasNormalized
  );
  if (exactMatch) return exactMatch.value;

  const fuzzyMatch = options.find((option) => {
    const optionValue = normalizeText(option.value);
    const optionLabel = normalizeText(option.label);
    return (
      optionValue.includes(aliasNormalized) ||
      aliasNormalized.includes(optionValue) ||
      optionLabel.includes(aliasNormalized) ||
      aliasNormalized.includes(optionLabel)
    );
  });
  if (fuzzyMatch) return fuzzyMatch.value;

  // If the catalog has options for this field but we found no match,
  // return null instead of the raw value — prevents sending invalid
  // values to the backend (e.g. "founder" when the field expects
  // "co-founder" or "founder/ceo").
  // Only fall through to raw value when the catalog is empty (no live
  // options loaded yet), so the system degrades gracefully.
  if (
    options.length > 0 ||
    requiresAgentExposedDirectoryCatalog(fieldId) ||
    !allowRawFallback
  ) {
    return null;
  }

  return aliasNormalized || trimmed;
}

function normalizeNumericValue(
  value: number | undefined
): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.round(value);
}

export function normalizeGeneratedRules(
  rules: z.infer<typeof directorySearchSchema>["filters"],
  availableOptions: DirectoryAssistantCatalog
): AssistantFilterRule[] {
  const catalog = normalizeAssistantCatalog(availableOptions);
  const normalizedRules: AssistantFilterRule[] = [];

  for (const rule of rules) {
    const field = FIELD_BY_ID[rule.fieldId];
    if (!field || field.requiresReferenceAccount) continue;
    if (!field.operators.includes(rule.operator as any)) continue;

    if (rule.kind === "categorical") {
      const values = rule.values
        .map((value) =>
          resolveCategoricalValue(rule.fieldId, value, catalog)
        )
        .filter((value): value is string => Boolean(value))
        .map((value) => value.trim())
        .filter(Boolean);

      if (values.length === 0) continue;

      normalizedRules.push({
        kind: "categorical",
        fieldId: rule.fieldId,
        operator: rule.operator,
        values: [...new Set(values)],
      } satisfies CategoricalFilterRule);
      continue;
    }

    if (rule.kind === "numeric") {
      const minValue = normalizeNumericValue(rule.value);
      const maxValue = normalizeNumericValue(rule.valueMax);

      if (rule.operator === "between") {
        if (minValue != null && maxValue != null) {
          normalizedRules.push({
            kind: "numeric",
            fieldId: rule.fieldId,
            operator: "between",
            value: Math.min(minValue, maxValue),
            valueMax: Math.max(minValue, maxValue),
          } satisfies NumericFilterRule);
        } else if (minValue != null) {
          normalizedRules.push({
            kind: "numeric",
            fieldId: rule.fieldId,
            operator: "gte",
            value: minValue,
          } satisfies NumericFilterRule);
        } else if (maxValue != null) {
          normalizedRules.push({
            kind: "numeric",
            fieldId: rule.fieldId,
            operator: "lte",
            value: maxValue,
          } satisfies NumericFilterRule);
        }
        continue;
      }

      const primaryValue = minValue ?? maxValue;
      if (primaryValue == null) continue;

      normalizedRules.push({
        kind: "numeric",
        fieldId: rule.fieldId,
        operator: rule.operator,
        value: primaryValue,
      } satisfies NumericFilterRule);
      continue;
    }

    const value = rule.value.trim();
    if (!value) continue;

    normalizedRules.push({
      kind: "text",
      fieldId: rule.fieldId,
      operator: rule.operator,
      value: rule.fieldId === "handle" ? value.replace(/^@+/, "") : value,
    } satisfies TextFilterRule);
  }

  return normalizedRules;
}

// ---------------------------------------------------------------------------
// Query payload
// ---------------------------------------------------------------------------

function deriveAccountType(
  rules: AssistantFilterRule[]
): QueryPayload["accountType"] {
  const entityRule = rules.find(
    (rule): rule is CategoricalFilterRule =>
      rule.kind === "categorical" &&
      rule.fieldId === "entity_type" &&
      rule.operator !== "excludes_any" &&
      rule.values.length === 1
  );

  if (!entityRule) return undefined;
  if (entityRule.values[0] === "person") return "individual";
  if (entityRule.values[0] === "organization") return "organization";
  return undefined;
}

function filterUnavailableRules(
  rules: AssistantFilterRule[]
): AssistantFilterRule[] {
  const accountType = deriveAccountType(rules);
  const activeFieldIds = new Set(rules.map((rule) => rule.fieldId));
  return rules.filter((rule) =>
    isFieldAvailable(rule.fieldId, accountType, activeFieldIds)
  );
}

export function buildQueryPayload(
  rules: AssistantFilterRule[]
): QueryPayload {
  const filteredRules = filterUnavailableRules(rules);
  return {
    accountType: deriveAccountType(filteredRules),
    filters: {
      id: "root",
      logic: "AND",
      filters: filteredRules,
      groups: [],
    },
  };
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

export function buildFieldCatalogText() {
  return SUPPORTED_FIELDS.map((field) => {
    const accountTypes =
      field.accountTypes.length > 0 ? field.accountTypes.join(", ") : "all";
    const operators = field.operators.join(", ");
    return `- ${field.id}: ${field.label} (${field.kind}, account types: ${accountTypes}, operators: ${operators})`;
  }).join("\n");
}

export function buildOptionsCatalogText(
  availableOptions: DirectoryAssistantCatalog
) {
  const lines = Object.entries(normalizeAssistantCatalog(availableOptions))
    .filter(([fieldId]) => isAgentExposedDirectoryField(fieldId))
    .filter(([, options]) => (options?.length ?? 0) > 0)
    .map(([fieldId, options]) => {
      const trimmed = options!
        .slice(0, 60)
        .map((option) => `${option.label} => ${option.value}`);
      return `- ${fieldId}: ${trimmed.join("; ")}`;
    });

  return lines.length > 0
    ? lines.join("\n")
    : "- No dynamic categorical options provided.";
}

export function buildCurrentSearchText(
  currentSearch:
    | AskAISearchResult
    | {
        summary: string;
        filters?: unknown;
      }
    | null
    | undefined
) {
  if (!currentSearch) return "No current search is active.";

  const lines = [`Current summary: ${currentSearch.summary}`];

  if ("source" in currentSearch && currentSearch.source === "directory") {
    lines.push(`Current filters: ${JSON.stringify(currentSearch.filters)}`);
  } else if ("source" in currentSearch && currentSearch.source === "common_followers") {
    lines.push(
      `Current source: common_followers (watchlist: ${currentSearch.watchlistShortId})`
    );
    lines.push(
      `Current filters: ${JSON.stringify(currentSearch.commonFollowersFilters)}`
    );
  } else if ("source" in currentSearch && currentSearch.source === "audience") {
    lines.push(
      `Current source: audience (${currentSearch.audienceShortId})`
    );
  } else if ("source" in currentSearch && currentSearch.source === "watchlist") {
    lines.push(
      `Current source: watchlist (${currentSearch.watchlistShortId})`
    );
  } else if ("filters" in currentSearch) {
    lines.push(`Current filters: ${JSON.stringify(currentSearch.filters)}`);
  }

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

function getOperatorLabel(rule: AssistantFilterRule): string {
  if (rule.kind === "categorical") {
    if (rule.operator === "includes_all") return "includes all";
    if (rule.operator === "excludes_any") return "excludes";
    return "includes";
  }

  if (rule.kind === "numeric") {
    if (rule.operator === "eq") return "equals";
    if (rule.operator === "gte") return ">=";
    if (rule.operator === "lte") return "<=";
    return "between";
  }

  return rule.operator === "equals" ? "equals" : "contains";
}

function formatRuleValue(
  fieldId: string,
  value: string,
  availableOptions: DirectoryAssistantCatalog
): string {
  const option = (availableOptions[fieldId] ?? []).find(
    (candidate) => candidate.value === value
  );
  return option?.label ?? formatCommonFollowersFacetValue(value);
}

export function buildFilterLabels(
  rules: AssistantFilterRule[],
  availableOptions: DirectoryAssistantCatalog
): string[] {
  return rules.map((rule) => {
    const field = FIELD_BY_ID[rule.fieldId];
    const fieldLabel = field?.label ?? rule.fieldId;
    const operatorLabel = getOperatorLabel(rule);

    if (rule.kind === "categorical") {
      const values = rule.values
        .map((value) =>
          formatRuleValue(rule.fieldId, value, availableOptions)
        )
        .join(", ");
      return `${fieldLabel} ${operatorLabel} ${values}`;
    }

    if (rule.kind === "numeric") {
      if (rule.operator === "between") {
        return `${fieldLabel} ${operatorLabel} ${rule.value} and ${rule.valueMax}`;
      }
      return `${fieldLabel} ${operatorLabel} ${rule.value}`;
    }

    return `${fieldLabel} ${operatorLabel} ${rule.value}`;
  });
}

// ---------------------------------------------------------------------------
// Preview
// ---------------------------------------------------------------------------

export async function fetchDirectoryPreview(
  filters: DirectoryFilterParams,
  authHeader: string | null
): Promise<{ totalCount: number; items: AskAIPreviewItem[] } | null> {
  if (!authHeader) return null;

  const params = buildDirectoryApiSearchParams(filters, {
    limit: 5,
    start: 0,
    sortBy: "quality_score_desc",
  });

  const response = await fetch(
    `${CREDBUZZ_API_URL}/directory/profiles?${params.toString()}`,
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
    const errorText = await response.text();
    console.error(
      "Directory assistant preview error:",
      response.status,
      errorText
    );
    return null;
  }

  const data = (await response.json()) as DirectoryProfilesResponse;
  const items: AskAIPreviewItem[] = (data.profiles ?? [])
    .slice(0, 5)
    .map((profile) => ({
      handle: `@${profile.author_handle}`,
      name: profile.twitter_name || profile.author_handle,
      profileImage: profile.profile_image_url || undefined,
      profession:
        profile.primary_profession || profile.profession || undefined,
      location: undefined,
      followers: profile.followers_count || 0,
      qualityScore: profile.quality_score || 0,
      tags: profile.tags || [],
    }));

  return {
    totalCount:
      typeof data.total_count === "number"
        ? data.total_count
        : Array.isArray(data.profiles)
          ? data.profiles.length
          : 0,
    items,
  };
}

// ---------------------------------------------------------------------------
// Full directory pipeline (generate → normalise → validate → preview → result)
// ---------------------------------------------------------------------------

export async function runDirectoryPipeline(opts: {
  generatedObject: DirectorySearchObject;
  generationError: unknown;
  recoveredFromMalformedOutput: boolean;
  availableOptions: DirectoryAssistantCatalog;
  authHeader: string | null;
  modelName: string;
}): Promise<{
  message: string;
  search: DirectorySearchResult | null;
  debug: { source: "ai" | "fallback" | "error"; reason?: string; model?: string };
}> {
  const {
    generatedObject,
    generationError,
    recoveredFromMalformedOutput,
    availableOptions,
    authHeader,
    modelName,
  } = opts;

  const catalog = normalizeAssistantCatalog(availableOptions);
  const correctedRules = crossFieldCorrectGeneratedRules(
    generatedObject.filters,
    catalog
  );
  const ruleIssues = collectAssistantRuleIssues(correctedRules, catalog);

  if (ruleIssues.length > 0) {
    return {
      message: describeAssistantRuleIssues(ruleIssues),
      search: null,
      debug: {
        source: generationError ? "fallback" : "ai",
        reason: describeAssistantRuleIssues(ruleIssues),
        model: modelName,
      },
    };
  }

  const normalizedRules = normalizeGeneratedRules(
    correctedRules,
    catalog
  );

  if (normalizedRules.length === 0) {
    return {
      message: generationError
        ? `${describeGenerationError(generationError, modelName)} I also couldn't extract a reliable fallback filter set from this prompt.`
        : "I couldn't map that request to supported directory filters yet. Try naming tags, locations, narratives, events, or numeric thresholds.",
      search: null,
      debug: {
        source: generationError ? "fallback" : "ai",
        reason: generationError
          ? describeGenerationError(generationError, modelName)
          : "No mappable filters were produced.",
        model: modelName,
      },
    };
  }

  const queryPayload = buildQueryPayload(normalizedRules);
  const validation = validateQueryPayload(queryPayload);

  if (!validation.valid) {
    console.error(
      "Directory assistant validation failed:",
      validation.errors
    );
    return {
      message:
        "I parsed the request, but the resulting filter set was invalid. Try being a bit more specific.",
      search: null,
      debug: {
        source: generationError ? "fallback" : "ai",
        reason: `Validation failed: ${validation.errors.map((e) => e.message).join("; ")}`,
        model: modelName,
      },
    };
  }

  const filters = queryPayloadToLegacyFilters(
    queryPayload
  ) as DirectoryFilterParams;
  const href = buildDirectoryAssistantHref(filters);
  const preview = await fetchDirectoryPreview(filters, authHeader);

  const search: DirectorySearchResult = {
    source: "directory",
    summary: generatedObject.summary,
    assumptions: generationError
      ? [
          ...generatedObject.assumptions,
          recoveredFromMalformedOutput
            ? "Recovered a usable filter set from the model response format."
            : describeGenerationError(generationError, modelName),
        ]
      : generatedObject.assumptions,
    href,
    filters,
    queryPayload,
    filterLabels: buildFilterLabels(
      queryPayload.filters.filters as AssistantFilterRule[],
      catalog
    ),
    preview,
  };

  return {
    message: generatedObject.summary,
    search,
    debug: {
      source: generationError ? "fallback" : "ai",
      reason: generationError
        ? recoveredFromMalformedOutput
          ? "Recovered filters from non-schema model output."
          : describeGenerationError(generationError, modelName)
        : undefined,
      model: modelName,
    },
  };
}
