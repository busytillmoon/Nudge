export type FilterValueType = "numeric" | "categorical" | "text" | "date" | "boolean";

export interface FilterTypeDef {
  id: string;
  label: string;
  valueType: FilterValueType;
  operatorKey: string;
  categoricalOptions?: { value: string; label: string }[];
  valuePlaceholder?: string;
  operators?: OperatorOption[];
  managedKeys?: string[];
  /** Whether this categorical filter supports any/all match mode. */
  hasMatchMode?: boolean;
  /** The API key for exclude values (e.g. "tags_none", "asset_class_none"). */
  excludeKey?: string;
}

export type OperatorType =
  | "greater_than"
  | "less_than"
  | "between"
  | "is"
  | "is_not"
  | "includes_all"
  | "contains"
  | "not_contains"
  | "before"
  | "after"
  | "on";

export type LogicalJoin = "and" | "or";

export interface OperatorOption {
  value: OperatorType;
  label: string;
}

export interface FilterRule {
  id: string;
  filterTypeId: string;
  operator: OperatorType | "";
  value: string;
  valueMax?: string;
  joinWithPrev?: LogicalJoin;
  groupPath?: string[];
  depth?: number;
}

export interface FilterConditionNode {
  id: string;
  type: "condition";
  joinWithPrev: LogicalJoin;
  filterTypeId: string;
  operator: OperatorType | "";
  value: string;
  valueMax?: string;
}

export interface FilterGroupNode {
  id: string;
  type: "group";
  joinWithPrev: LogicalJoin;
  children: FilterQueryNode[];
}

export type FilterQueryNode = FilterConditionNode | FilterGroupNode;

export interface FilterQuery {
  id: string;
  children: FilterQueryNode[];
}
