/**
 * DOPAMYN QUERY ENGINE — Core Types
 *
 * Formal type definitions for the query model used by the Directory.
 * Covers account-type gating, filter rules, logic groups, sort, and limits.
 */

// ---------------------------------------------------------------------------
// Account types
// ---------------------------------------------------------------------------

/** The two top-level account types that gate which fields are available. */
export type AccountType = "individual" | "organization";

// ---------------------------------------------------------------------------
// Field kinds & operators
// ---------------------------------------------------------------------------

export type FieldKind = "categorical" | "numeric" | "text";

/**
 * Categorical operators:
 *  - includes_any  → at least one value matches
 *  - includes_all  → every value matches
 *  - excludes_any  → none of the values match
 *
 * Numeric operators:
 *  - eq / gte / lte / between
 *
 * Text operators:
 *  - contains / equals
 *
 * Trend operators (numeric time-series only):
 *  - rising / falling / stable
 */
export type CategoricalOperator = "includes_any" | "includes_all" | "excludes_any";
export type NumericOperator = "eq" | "gte" | "lte" | "between";
export type TextOperator = "contains" | "equals";
export type TrendOperator = "rising" | "falling" | "stable";

export type FilterOperator =
  | CategoricalOperator
  | NumericOperator
  | TextOperator
  | TrendOperator;

// ---------------------------------------------------------------------------
// Timeframes
// ---------------------------------------------------------------------------

export type Timeframe = "7d" | "30d" | "90d";

// ---------------------------------------------------------------------------
// Filter rule (single condition)
// ---------------------------------------------------------------------------

export interface CategoricalFilterRule {
  kind: "categorical";
  fieldId: string;
  operator: CategoricalOperator;
  values: string[];
}

export interface NumericFilterRule {
  kind: "numeric";
  fieldId: string;
  operator: NumericOperator;
  value?: number;
  valueMax?: number;
  timeframe?: Timeframe;
}

export interface TextFilterRule {
  kind: "text";
  fieldId: string;
  operator: TextOperator;
  value: string;
}

export interface TrendFilterRule {
  kind: "trend";
  fieldId: string;
  operator: TrendOperator;
  timeframe: Timeframe;
}

export type FilterRule =
  | CategoricalFilterRule
  | NumericFilterRule
  | TextFilterRule
  | TrendFilterRule;

// ---------------------------------------------------------------------------
// Logic groups
// ---------------------------------------------------------------------------

export type LogicOperator = "AND" | "OR";

/**
 * A filter group contains 1+ filter rules joined by a logic operator.
 * Groups can nest up to `MAX_GROUP_DEPTH` (3) levels deep.
 */
export interface FilterGroup {
  id: string;
  logic: LogicOperator;
  filters: FilterRule[];
  groups: FilterGroup[];
}

export const MAX_GROUP_DEPTH = 3;

// ---------------------------------------------------------------------------
// Sort
// ---------------------------------------------------------------------------

export type SortDirection = "asc" | "desc";

export interface SortRule {
  fieldId: string;
  direction: SortDirection;
}

// ---------------------------------------------------------------------------
// Full query payload
// ---------------------------------------------------------------------------

export interface QueryPayload {
  /** Optional: restrict fields to a specific account type. */
  accountType?: AccountType;

  /** Optional: reference account for relationship-based filters. */
  referenceAccountId?: string;

  /** Top-level filter group (root). */
  filters: FilterGroup;

  /** Sort (only numeric/percentage/growth/score fields are sortable). */
  sort?: SortRule;

  /** Result limit (1–10 000, integer only). */
  limit?: number;
}

// ---------------------------------------------------------------------------
// Validation result
// ---------------------------------------------------------------------------

export interface ValidationError {
  path: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}
