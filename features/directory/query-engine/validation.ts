/**
 * DOPAMYN QUERY ENGINE — Zod Validation
 *
 * Runtime validation for query payloads. Covers:
 *  - Account type gating
 *  - Operator validity per field kind
 *  - Numeric bounds (min/max, non-negative, percentage 0-100)
 *  - Between operator: min ≤ max
 *  - Trend operators only on time-series fields
 *  - Timeframe only on fields that support it
 *  - Logic groups: ≥1 filter per group, max depth 3
 *  - Sort: only sortable fields
 *  - Limit: integer 1–10 000
 *  - Field dependency rules
 *  - Reference account requirements
 */

import { z } from "zod";
import { FIELD_BY_ID } from "./field-registry";
import type {
  AccountType,
  CategoricalOperator,
  NumericOperator,
  TextOperator,
  TrendOperator,
  FilterOperator,
  ValidationError,
  ValidationResult,
} from "./types";
import { MAX_GROUP_DEPTH } from "./types";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const accountTypeSchema = z.enum(["individual", "organization"]).optional();

const categoricalOperatorSchema = z.enum(["includes_any", "includes_all", "excludes_any"]);
const numericOperatorSchema = z.enum(["eq", "gte", "lte", "between"]);
const textOperatorSchema = z.enum(["contains", "equals"]);
const trendOperatorSchema = z.enum(["rising", "falling", "stable"]);
const timeframeSchema = z.enum(["7d", "30d", "90d"]);
const logicOperatorSchema = z.enum(["AND", "OR"]);
const sortDirectionSchema = z.enum(["asc", "desc"]);

const categoricalFilterRuleSchema = z.object({
  kind: z.literal("categorical"),
  fieldId: z.string().min(1),
  operator: categoricalOperatorSchema,
  values: z.array(z.string().min(1)).min(1, "At least one value is required"),
});

const numericFilterRuleSchema = z.object({
  kind: z.literal("numeric"),
  fieldId: z.string().min(1),
  operator: numericOperatorSchema,
  value: z.number().optional(),
  valueMax: z.number().optional(),
  timeframe: timeframeSchema.optional(),
});

const textFilterRuleSchema = z.object({
  kind: z.literal("text"),
  fieldId: z.string().min(1),
  operator: textOperatorSchema,
  value: z.string().min(1, "Text value is required"),
});

const trendFilterRuleSchema = z.object({
  kind: z.literal("trend"),
  fieldId: z.string().min(1),
  operator: trendOperatorSchema,
  timeframe: timeframeSchema,
});

const filterRuleSchema = z.discriminatedUnion("kind", [
  categoricalFilterRuleSchema,
  numericFilterRuleSchema,
  textFilterRuleSchema,
  trendFilterRuleSchema,
]);

// Recursive filter group (with depth limit enforced separately)
const baseFilterGroupSchema = z.object({
  id: z.string().min(1),
  logic: logicOperatorSchema,
  filters: z.array(filterRuleSchema),
});

type FilterGroupInput = z.infer<typeof baseFilterGroupSchema> & {
  groups: FilterGroupInput[];
};

const filterGroupSchema: z.ZodType<FilterGroupInput> = baseFilterGroupSchema.extend({
  groups: z.lazy(() => z.array(filterGroupSchema)),
});

const sortRuleSchema = z.object({
  fieldId: z.string().min(1),
  direction: sortDirectionSchema,
});

export const queryPayloadSchema = z.object({
  accountType: accountTypeSchema,
  referenceAccountId: z.string().optional(),
  filters: filterGroupSchema,
  sort: sortRuleSchema.optional(),
  limit: z.number().int().min(1).max(10_000).optional(),
});

export type QueryPayloadInput = z.infer<typeof queryPayloadSchema>;

// ---------------------------------------------------------------------------
// Semantic validation (beyond structural Zod checks)
// ---------------------------------------------------------------------------

/**
 * Validate a query payload against the full spec rules.
 * Returns a list of errors; empty = valid.
 */
export function validateQueryPayload(input: unknown): ValidationResult {
  // Step 1: structural parse
  const parseResult = queryPayloadSchema.safeParse(input);
  if (!parseResult.success) {
    return {
      valid: false,
      errors: parseResult.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
        code: "PARSE_ERROR",
      })),
    };
  }

  const payload = parseResult.data;
  const errors: ValidationError[] = [];
  const accountType = payload.accountType as AccountType | undefined;

  // Collect all active field IDs for dependency checking
  const activeFieldIds = new Set<string>();
  collectActiveFieldIds(payload.filters, activeFieldIds);

  // Step 2: validate filters recursively
  validateFilterGroup(
    payload.filters,
    accountType,
    payload.referenceAccountId,
    activeFieldIds,
    errors,
    "filters",
    1
  );

  // Step 3: validate sort
  if (payload.sort) {
    const sortField = FIELD_BY_ID[payload.sort.fieldId];
    if (!sortField) {
      errors.push({
        path: "sort.fieldId",
        message: `Unknown field "${payload.sort.fieldId}"`,
        code: "UNKNOWN_FIELD",
      });
    } else if (!sortField.sortable) {
      errors.push({
        path: "sort.fieldId",
        message: `Field "${sortField.label}" is not sortable`,
        code: "NOT_SORTABLE",
      });
    } else if (
      accountType &&
      sortField.accountTypes.length > 0 &&
      !sortField.accountTypes.includes(accountType)
    ) {
      errors.push({
        path: "sort.fieldId",
        message: `Field "${sortField.label}" is not available for account type "${accountType}"`,
        code: "ACCOUNT_TYPE_MISMATCH",
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function collectActiveFieldIds(
  group: FilterGroupInput,
  out: Set<string>
): void {
  for (const rule of group.filters) {
    out.add(rule.fieldId);
  }
  for (const sub of group.groups) {
    collectActiveFieldIds(sub, out);
  }
}

function validateFilterGroup(
  group: FilterGroupInput,
  accountType: AccountType | undefined,
  referenceAccountId: string | undefined,
  activeFieldIds: Set<string>,
  errors: ValidationError[],
  path: string,
  depth: number
): void {
  // Max depth check
  if (depth > MAX_GROUP_DEPTH) {
    errors.push({
      path,
      message: `Filter groups cannot nest deeper than ${MAX_GROUP_DEPTH} levels`,
      code: "MAX_DEPTH_EXCEEDED",
    });
    return;
  }

  // Must have at least 1 filter or 1 sub-group
  if (group.filters.length === 0 && group.groups.length === 0) {
    errors.push({
      path,
      message: "Filter group must contain at least one filter or sub-group",
      code: "EMPTY_GROUP",
    });
  }

  // Validate each filter rule
  for (let i = 0; i < group.filters.length; i++) {
    const rule = group.filters[i];
    const rulePath = `${path}.filters[${i}]`;
    validateFilterRule(rule, accountType, referenceAccountId, activeFieldIds, errors, rulePath);
  }

  // Validate sub-groups
  for (let i = 0; i < group.groups.length; i++) {
    validateFilterGroup(
      group.groups[i],
      accountType,
      referenceAccountId,
      activeFieldIds,
      errors,
      `${path}.groups[${i}]`,
      depth + 1
    );
  }
}

function validateFilterRule(
  rule: z.infer<typeof filterRuleSchema>,
  accountType: AccountType | undefined,
  referenceAccountId: string | undefined,
  activeFieldIds: Set<string>,
  errors: ValidationError[],
  path: string
): void {
  const field = FIELD_BY_ID[rule.fieldId];

  if (!field) {
    errors.push({
      path: `${path}.fieldId`,
      message: `Unknown field "${rule.fieldId}"`,
      code: "UNKNOWN_FIELD",
    });
    return;
  }

  // Account type gating
  if (
    accountType &&
    field.accountTypes.length > 0 &&
    !field.accountTypes.includes(accountType)
  ) {
    errors.push({
      path: `${path}.fieldId`,
      message: `Field "${field.label}" is not available for account type "${accountType}"`,
      code: "ACCOUNT_TYPE_MISMATCH",
    });
  }

  // Operator validity
  if (!field.operators.includes(rule.operator as FilterOperator)) {
    errors.push({
      path: `${path}.operator`,
      message: `Operator "${rule.operator}" is not allowed for field "${field.label}"`,
      code: "INVALID_OPERATOR",
    });
  }

  // Field dependency
  if (field.dependsOn && !activeFieldIds.has(field.dependsOn)) {
    errors.push({
      path: `${path}.fieldId`,
      message: `Field "${field.label}" requires "${field.dependsOn}" to be set first`,
      code: "MISSING_DEPENDENCY",
    });
  }

  // Reference account requirement
  if (field.requiresReferenceAccount && !referenceAccountId) {
    errors.push({
      path: `${path}.fieldId`,
      message: `Field "${field.label}" requires a reference account ID`,
      code: "MISSING_REFERENCE_ACCOUNT",
    });
  }

  // Kind-specific validation
  if (rule.kind === "numeric") {
    validateNumericRule(rule, field, errors, path);
  }

  if (rule.kind === "trend") {
    if (!field.supportsTrend) {
      errors.push({
        path: `${path}.operator`,
        message: `Trend operators are not supported for field "${field.label}"`,
        code: "TREND_NOT_SUPPORTED",
      });
    }
  }
}

function validateNumericRule(
  rule: z.infer<typeof numericFilterRuleSchema>,
  field: { label: string; min?: number; max?: number; nonNegative?: boolean; isPercentage?: boolean; supportsTimeframe?: boolean },
  errors: ValidationError[],
  path: string
): void {
  const operator = rule.operator as NumericOperator;

  // Value presence based on operator
  if (operator === "between") {
    if (rule.value == null && rule.valueMax == null) {
      errors.push({
        path,
        message: "Between operator requires at least one bound",
        code: "MISSING_VALUE",
      });
    }
    // min ≤ max
    if (rule.value != null && rule.valueMax != null && rule.value > rule.valueMax) {
      errors.push({
        path,
        message: `Min value (${rule.value}) must be ≤ max value (${rule.valueMax})`,
        code: "INVALID_BOUNDS",
      });
    }
  } else if (operator === "eq" || operator === "gte" || operator === "lte") {
    if (rule.value == null) {
      errors.push({
        path: `${path}.value`,
        message: `Value is required for operator "${operator}"`,
        code: "MISSING_VALUE",
      });
    }
  }

  // Non-negative check
  if (field.nonNegative) {
    if (rule.value != null && rule.value < 0) {
      errors.push({
        path: `${path}.value`,
        message: `"${field.label}" must be non-negative`,
        code: "NEGATIVE_VALUE",
      });
    }
    if (rule.valueMax != null && rule.valueMax < 0) {
      errors.push({
        path: `${path}.valueMax`,
        message: `"${field.label}" max must be non-negative`,
        code: "NEGATIVE_VALUE",
      });
    }
  }

  // Percentage bounds (0–100)
  if (field.isPercentage) {
    if (rule.value != null && (rule.value < 0 || rule.value > 100)) {
      errors.push({
        path: `${path}.value`,
        message: `"${field.label}" must be between 0 and 100`,
        code: "OUT_OF_RANGE",
      });
    }
    if (rule.valueMax != null && (rule.valueMax < 0 || rule.valueMax > 100)) {
      errors.push({
        path: `${path}.valueMax`,
        message: `"${field.label}" max must be between 0 and 100`,
        code: "OUT_OF_RANGE",
      });
    }
  }

  // General min/max bounds from field descriptor
  if (field.min != null) {
    if (rule.value != null && rule.value < field.min) {
      errors.push({
        path: `${path}.value`,
        message: `"${field.label}" minimum is ${field.min}`,
        code: "BELOW_MIN",
      });
    }
  }
  if (field.max != null) {
    if (rule.value != null && rule.value > field.max) {
      errors.push({
        path: `${path}.value`,
        message: `"${field.label}" maximum is ${field.max}`,
        code: "ABOVE_MAX",
      });
    }
    if (rule.valueMax != null && rule.valueMax > field.max) {
      errors.push({
        path: `${path}.valueMax`,
        message: `"${field.label}" max maximum is ${field.max}`,
        code: "ABOVE_MAX",
      });
    }
  }

  // Timeframe validation
  if (rule.timeframe && !field.supportsTimeframe) {
    errors.push({
      path: `${path}.timeframe`,
      message: `Timeframe is not supported for field "${field.label}"`,
      code: "TIMEFRAME_NOT_SUPPORTED",
    });
  }
}
