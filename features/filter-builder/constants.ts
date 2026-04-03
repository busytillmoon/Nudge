import type { LogicalJoin, OperatorOption } from "./types";

export const DEFAULT_NUMERIC_OPERATORS: OperatorOption[] = [
  { value: "greater_than", label: "Is more than" },
  { value: "less_than", label: "Is less than" },
  { value: "between", label: "Is between" },
];

export const DEFAULT_CATEGORICAL_OPERATORS: OperatorOption[] = [
  { value: "is", label: "Is" },
  { value: "is_not", label: "Is not" },
  { value: "includes_all", label: "Includes all" },
];

export const DEFAULT_TEXT_OPERATORS: OperatorOption[] = [
  { value: "contains", label: "Contains" },
  { value: "not_contains", label: "Does not contain" },
  { value: "is", label: "Is" },
  { value: "is_not", label: "Is not" },
];

export const DEFAULT_DATE_OPERATORS: OperatorOption[] = [
  { value: "on", label: "On" },
  { value: "before", label: "Before" },
  { value: "after", label: "After" },
];

export const DEFAULT_BOOLEAN_OPERATORS: OperatorOption[] = [
  { value: "is", label: "Is" },
  { value: "is_not", label: "Is not" },
];

export const DEFAULT_JOIN_OPTIONS: { value: LogicalJoin; label: string }[] = [
  { value: "and", label: "AND" },
  { value: "or", label: "OR" },
];
