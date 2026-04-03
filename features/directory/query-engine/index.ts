/**
 * DOPAMYN QUERY ENGINE
 *
 * Public API surface:
 *  - Types: AccountType, FieldKind, FilterRule, FilterGroup, QueryPayload, etc.
 *  - Field registry: FIELD_REGISTRY, FIELD_BY_ID, getFieldsForAccountType, etc.
 *  - Validation: queryPayloadSchema, validateQueryPayload
 *  - Legacy bridge: queryPayloadToLegacyFilters, legacyFiltersToQueryPayload
 */

// Types
export type {
  AccountType,
  FieldKind,
  CategoricalOperator,
  NumericOperator,
  TextOperator,
  TrendOperator,
  FilterOperator,
  Timeframe,
  CategoricalFilterRule,
  NumericFilterRule,
  TextFilterRule,
  TrendFilterRule,
  FilterRule,
  LogicOperator,
  FilterGroup,
  SortDirection,
  SortRule,
  QueryPayload,
  ValidationError,
  ValidationResult,
} from "./types";

export { MAX_GROUP_DEPTH } from "./types";

// Field registry
export type { FieldDescriptor } from "./field-registry";

export {
  FIELD_REGISTRY,
  FIELD_BY_ID,
  getFieldsForAccountType,
  getFieldsByGroup,
  isFieldAvailable,
  getSortableFields,
} from "./field-registry";

// Validation
export {
  queryPayloadSchema,
  validateQueryPayload,
} from "./validation";
export type { QueryPayloadInput } from "./validation";

// Legacy bridge
export {
  queryPayloadToLegacyFilters,
  legacyFiltersToQueryPayload,
} from "./legacy-bridge";
