"use client";

import * as React from "react";
import { Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FilterRuleRow } from "./FilterRuleRow";
import { DEFAULT_JOIN_OPTIONS } from "./constants";
import {
  addConditionToGroup,
  addGroupToGroup,
  areAllConditionsComplete,
  createEmptyFilterQuery,
  flattenQueryToRules,
  removeNodeFromQuery,
  rulesToQuery,
  updateConditionInQuery,
  updateGroupJoinInQuery,
  updateNodeJoinInQuery,
} from "./query";
import type {
  FilterConditionNode,
  FilterQuery,
  FilterQueryNode,
  FilterRule,
  FilterTypeDef,
  LogicalJoin,
  OperatorOption,
} from "./types";

export interface FilterBuilderProps {
  filterTypes: FilterTypeDef[];
  rules: FilterRule[];
  onRulesChange: (rules: FilterRule[]) => void;
  query?: FilterQuery;
  onQueryChange?: (query: FilterQuery) => void;
  numericOperators?: OperatorOption[];
  title?: string;
  addButtonTooltip?: string;
  addButtonDisabledTooltip?: string;
  metricPlaceholder?: string;
  operatorPlaceholder?: string;
  valuePlaceholder?: string;
  showAddButton?: boolean;
  showAdvancedActions?: boolean;
  compactMode?: boolean;
  showSectionHeading?: boolean;
  matchLeadLabel?: string;
  matchTailLabel?: string;
  /** Tree-style advanced filter builder with colored AND/OR badges and pills */
  treeMode?: boolean;
}

const syncRootConditionJoins = (query: FilterQuery, joinWithPrev: LogicalJoin): FilterQuery => ({
  ...query,
  children: query.children.map((node, index) => {
    if (node.type !== "condition") return node;
    return {
      ...node,
      joinWithPrev: index === 0 ? "and" : joinWithPrev,
    };
  }),
});

const getRootJoin = (query: FilterQuery): LogicalJoin => {
  const firstConditionWithJoin = query.children.find(
    (node, index) => index > 0 && node.type === "condition"
  );
  if (!firstConditionWithJoin || firstConditionWithJoin.type !== "condition") {
    return "and";
  }
  return firstConditionWithJoin.joinWithPrev || "and";
};

/** Color config for AND/OR group badges */
const GROUP_JOIN_COLORS = {
  and: {
    badge: "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200",
    border: "border-emerald-200",
    bg: "bg-emerald-50/40",
    addBtn: "text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50",
  },
  or: {
    badge: "bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-200",
    border: "border-orange-200",
    bg: "bg-orange-50/40",
    addBtn: "text-orange-600 hover:text-orange-800 hover:bg-orange-50",
  },
} as const;

const queryHasConfiguredNodes = (nodes: FilterQueryNode[]): boolean =>
  nodes.some((node) => {
    if (node.type === "group") {
      return true;
    }

    return Boolean(node.filterTypeId || node.operator || node.value || node.valueMax);
  });

const getTreeGroupSurface = (depth: number): string => {
  if (depth <= 1) {
    return "border-subtle-border/70 bg-[color-mix(in_srgb,var(--secondary-bg)_34%,white_66%)]";
  }

  if (depth === 2) {
    return "border-subtle-border/75 bg-[color-mix(in_srgb,var(--secondary-bg)_46%,white_54%)]";
  }

  return "border-subtle-border/80 bg-[color-mix(in_srgb,var(--secondary-bg)_58%,white_42%)]";
};

export function FilterBuilder({
  filterTypes,
  rules,
  onRulesChange,
  query,
  onQueryChange,
  numericOperators,
  title = "Filters",
  addButtonTooltip = "Add condition",
  addButtonDisabledTooltip = "Fill existing conditions before adding a new one",
  metricPlaceholder,
  operatorPlaceholder,
  valuePlaceholder,
  showAddButton = true,
  showAdvancedActions = true,
  compactMode = false,
  showSectionHeading = true,
  matchLeadLabel = "Include accounts matching",
  matchTailLabel = "of the following filters:",
  treeMode = false,
}: FilterBuilderProps) {
  const hasExternalQueryController = Boolean(query && onQueryChange);

  const [internalQuery, setInternalQuery] = React.useState<FilterQuery>(() => {
    if (query) return query;
    return rulesToQuery(rules, filterTypes);
  });

  React.useEffect(() => {
    if (hasExternalQueryController || query) return;
    setInternalQuery(rulesToQuery(rules, filterTypes));
  }, [rules, filterTypes, hasExternalQueryController, query]);

  const activeQuery = hasExternalQueryController && query ? query : internalQuery;

  const commitQuery = React.useCallback(
    (nextQuery: FilterQuery) => {
      if (hasExternalQueryController && onQueryChange) {
        onQueryChange(nextQuery);
      } else {
        setInternalQuery(nextQuery);
      }
      onRulesChange(flattenQueryToRules(nextQuery));
    },
    [hasExternalQueryController, onQueryChange, onRulesChange]
  );

  React.useEffect(() => {
    if (rules.length > 0) return;
    if (activeQuery.children.length > 0) return;
    commitQuery(createEmptyFilterQuery());
  }, [activeQuery.children.length, commitQuery, rules.length]);

  const canAddCondition = areAllConditionsComplete(activeQuery, filterTypes);
  const [compactJoinPreference, setCompactJoinPreference] = React.useState<LogicalJoin>(() =>
    getRootJoin(activeQuery)
  );

  React.useEffect(() => {
    if (!compactMode) return;
    const nextJoin = getRootJoin(activeQuery);
    if (activeQuery.children.some((node, index) => index > 0 && node.type === "condition")) {
      setCompactJoinPreference(nextJoin);
    }
  }, [activeQuery, compactMode]);

  const onUpdateCondition = (conditionId: string, updates: Partial<FilterConditionNode>) => {
    const next = updateConditionInQuery(activeQuery, conditionId, (condition) => ({
      ...condition,
      ...updates,
    }));
    commitQuery(next);
  };

  const onRemoveNode = (nodeId: string) => {
    commitQuery(removeNodeFromQuery(activeQuery, nodeId));
  };

  const onAddConditionToGroup = (groupId: string) => {
    const next = addConditionToGroup(activeQuery, groupId);
    if (compactMode && groupId === activeQuery.id) {
      commitQuery(syncRootConditionJoins(next, compactJoinPreference));
      return;
    }
    commitQuery(next);
  };

  const onAddGroupToGroup = (groupId: string) => {
    commitQuery(addGroupToGroup(activeQuery, groupId));
  };

  const onUpdateGroupJoin = (groupId: string, joinWithPrev: LogicalJoin) => {
    commitQuery(updateGroupJoinInQuery(activeQuery, groupId, joinWithPrev));
  };

  const onUpdateRootJoin = (joinWithPrev: LogicalJoin) => {
    setCompactJoinPreference(joinWithPrev);
    commitQuery(syncRootConditionJoins(activeQuery, joinWithPrev));
  };

  const canClearRootGroup = React.useMemo(() => {
    if (activeQuery.children.length > 1) return true;
    return queryHasConfiguredNodes(activeQuery.children);
  }, [activeQuery.children]);

  const onUpdateNodeJoin = (nodeId: string, joinWithPrev: LogicalJoin) => {
    commitQuery(updateNodeJoinInQuery(activeQuery, nodeId, joinWithPrev));
  };

  const renderTreeGroupActions = (groupId: string, isRootGroup: boolean) => (
    <div className="ml-auto flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        className="inline-flex h-8 items-center gap-1 rounded-full border border-subtle-border bg-primary-card px-3 text-xs font-medium text-secondary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
        onClick={() => onAddConditionToGroup(groupId)}
      >
        <Plus className="size-3.5" />
        Rule
      </button>
      <button
        type="button"
        className="inline-flex h-8 items-center gap-1 rounded-full border border-subtle-border bg-primary-card px-3 text-xs font-medium text-secondary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
        onClick={() => onAddGroupToGroup(groupId)}
      >
        <Plus className="size-3.5" />
        Group
      </button>
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-subtle-border bg-primary-card text-secondary-text transition-colors hover:border-red/25 hover:bg-red/5 hover:text-red disabled:cursor-not-allowed disabled:opacity-45"
        onClick={() => {
          if (isRootGroup) {
            commitQuery(createEmptyFilterQuery());
            return;
          }
          onRemoveNode(groupId);
        }}
        title={isRootGroup ? "Clear builder" : "Remove group"}
        aria-label={isRootGroup ? "Clear builder" : "Remove group"}
        disabled={isRootGroup ? !canClearRootGroup : false}
      >
        <span className="text-sm leading-none font-medium">&times;</span>
      </button>
    </div>
  );

  const renderTreeJoin = (nodeId: string, joinWithPrev: LogicalJoin) => {
    const colors = GROUP_JOIN_COLORS[joinWithPrev];

    return (
      <button
        type="button"
        onClick={() => onUpdateNodeJoin(nodeId, joinWithPrev === "and" ? "or" : "and")}
        className={cn(
          "inline-flex h-7 items-center gap-1 rounded-md border px-3 text-[11px] font-bold uppercase tracking-[0.18em] transition-colors",
          colors.badge
        )}
      >
        {joinWithPrev.toUpperCase()}
        <svg className="size-3 opacity-60" viewBox="0 0 12 12" fill="none">
          <path
            d="M3 5l3 3 3-3"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    );
  };

  const renderTreeNodes = (
    nodes: FilterQueryNode[],
    groupId: string,
    depth: number,
    isRootGroup: boolean
  ): React.ReactNode => (
    <div className={cn("space-y-2.5", !isRootGroup && "space-y-2")}>
      {isRootGroup ? (
        <div className="flex items-center gap-3">{renderTreeGroupActions(groupId, true)}</div>
      ) : null}

      {nodes.map((node, index) => (
        <div key={node.id} className="space-y-1.5">
          {index > 0 ? (
            <div className="flex items-center gap-3 pl-1">
              {renderTreeJoin(node.id, node.joinWithPrev || "and")}
            </div>
          ) : null}

          {node.type === "condition" ? (
            <FilterRuleRow
              condition={node}
              filterTypes={filterTypes}
              usedFilterTypeIds={[]}
              isFirstInGroup={index === 0}
              groupDepth={depth}
              onUpdate={(updates) => onUpdateCondition(node.id, updates)}
              onRemove={() => onRemoveNode(node.id)}
              onAddSiblingCondition={() => onAddConditionToGroup(groupId)}
              onAddSiblingGroup={() => onAddGroupToGroup(groupId)}
              metricPlaceholder={metricPlaceholder}
              operatorPlaceholder={operatorPlaceholder}
              valuePlaceholder={valuePlaceholder}
              numericOperators={numericOperators}
              treeMode
              hideJoinControl
            />
          ) : (
            <div className={cn("rounded-[22px] border p-2.5", getTreeGroupSurface(depth + 1))}>
              <div className="flex items-center">
                {renderTreeGroupActions(node.id, false)}
              </div>
              <div className="mt-2.5 pl-4">
                {renderTreeNodes(node.children, node.id, depth + 1, false)}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );

  /* ── Default (non-tree) rendering ── */
  const renderNodes = (
    nodes: FilterQueryNode[],
    groupId: string,
    depth: number,
    isRootGroup: boolean
  ) => {
    const compactRootRows = compactMode && isRootGroup && depth === 0;
    return (
      <div
        className={cn(
          "space-y-2.5",
          compactRootRows &&
            "space-y-0 rounded-xl border border-subtle-border bg-primary-card divide-y divide-subtle-border"
        )}
      >
        {nodes.map((node, index) => {
          if (node.type === "condition") {
            return (
              <div key={node.id} className={cn(compactRootRows && "px-2.5 py-2")}>
                <FilterRuleRow
                  condition={node}
                  filterTypes={filterTypes}
                  usedFilterTypeIds={[]}
                  isFirstInGroup={index === 0}
                  groupDepth={depth}
                  onUpdate={(updates) => onUpdateCondition(node.id, updates)}
                  onRemove={() => onRemoveNode(node.id)}
                  onAddSiblingCondition={() => onAddConditionToGroup(groupId)}
                  onAddSiblingGroup={() => onAddGroupToGroup(groupId)}
                  showBranchGuide={depth > 0 && index === 0}
                  metricPlaceholder={metricPlaceholder}
                  operatorPlaceholder={operatorPlaceholder}
                  valuePlaceholder={valuePlaceholder}
                  numericOperators={numericOperators}
                  hideJoinControl={compactMode && isRootGroup}
                  showInlineAddRemove={compactMode && isRootGroup}
                />
              </div>
            );
          }

          return (
            <div
              key={node.id}
              className="rounded-xl border border-subtle-border/60 bg-subtle-bg/40 p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  {index > 0 ? (
                    <Select
                      value={node.joinWithPrev}
                      onValueChange={(next) =>
                        onUpdateGroupJoin(node.id, next as LogicalJoin)
                      }
                    >
                      <SelectTrigger className="h-9 w-[96px] bg-secondary-bg border-subtle-border">
                        <SelectValue placeholder="AND/OR" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEFAULT_JOIN_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="h-9 px-3 rounded-lg border border-subtle-border bg-secondary-bg text-sm font-medium text-primary-text flex items-center">
                      Group
                    </div>
                  )}
                  <span className="text-xs text-tertiary-text">Condition Group</span>
                </div>

                {!isRootGroup && (
                  <Button
                    type="button"
                    variant="tertiary"
                    size="icon-sm"
                    className="rounded-lg text-tertiary-text hover:text-red hover:bg-red/5 transition-colors"
                    onClick={() => onRemoveNode(node.id)}
                    title="Delete group"
                  >
                    <span className="text-sm leading-none">×</span>
                  </Button>
                )}
              </div>

              <div className="pl-3 border-l-2 border-subtle-border/60">
                {renderNodes(node.children, node.id, depth + 1, false)}
              </div>

              {showAdvancedActions && (
                <div className="mt-3 flex items-center gap-4 pl-3">
                  <button
                    type="button"
                    className="text-sm font-medium text-red hover:text-dark-red transition-colors"
                    onClick={() => onAddConditionToGroup(node.id)}
                  >
                    + Add Condition
                  </button>
                  <button
                    type="button"
                    className="text-sm font-medium text-red hover:text-dark-red transition-colors"
                    onClick={() => onAddGroupToGroup(node.id)}
                  >
                    + Add Condition Group
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  /* ── Tree-mode render ── */
  if (treeMode) {
    return (
      <div>
        {showSectionHeading && (
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-primary-text">{title}</h4>
            <p className="text-xs text-tertiary-text mt-0.5">
              Build conditions to filter your audience
            </p>
          </div>
        )}

        {renderTreeNodes(activeQuery.children, activeQuery.id, 0, true)}
      </div>
    );
  }

  /* ── Default render ── */
  return (
    <div>
      {showSectionHeading && (
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-primary-text">{title}</h4>
            <p className="text-xs text-tertiary-text mt-0.5">
              Build conditions to filter your audience
            </p>
          </div>
          {showAddButton && (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Button
                      type="button"
                      variant="tertiary"
                      size="icon"
                      className="h-8 w-8 rounded-full border border-subtle-border hover:bg-subtle-bg disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => onAddConditionToGroup(activeQuery.id)}
                      disabled={!canAddCondition}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{!canAddCondition ? addButtonDisabledTooltip : addButtonTooltip}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      )}

      {compactMode && (
        <div className="mb-2 flex flex-wrap items-center gap-2 font-medium text-primary-text">
          <span className="text-xs font-semibold text-primary-text">{matchLeadLabel}</span>
          <Select
            value={compactJoinPreference}
            onValueChange={(next) => onUpdateRootJoin(next as LogicalJoin)}
          >
            <SelectTrigger className="h-8 w-[96px] rounded-lg bg-secondary-bg border-subtle-border text-xs font-semibold text-primary-text capitalize">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="and" className="capitalize text-sm">all</SelectItem>
              <SelectItem value="or" className="capitalize text-sm">any</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-xs font-medium text-secondary-text">{matchTailLabel}</span>
        </div>
      )}

      {!compactMode && (
        <div className="flex items-center gap-2 w-full mb-2 pl-[100px]">
          <span className="min-w-[180px] max-w-[220px] text-2xs font-medium text-tertiary-text uppercase tracking-wider">
            Column
          </span>
          <span className="w-[160px] text-2xs font-medium text-tertiary-text uppercase tracking-wider">
            Operator
          </span>
          <span className="min-w-[220px] flex-1 text-2xs font-medium text-tertiary-text uppercase tracking-wider">
            Value
          </span>
          <span className="w-9" />
        </div>
      )}

      {renderNodes(activeQuery.children, activeQuery.id, 0, true)}

      {!showSectionHeading && showAddButton && (
        <div className="mt-3">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button
                    type="button"
                    variant="tertiary"
                    size="icon"
                    className="h-8 w-8 rounded-full border border-subtle-border hover:bg-subtle-bg disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => onAddConditionToGroup(activeQuery.id)}
                    disabled={!canAddCondition}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>{!canAddCondition ? addButtonDisabledTooltip : addButtonTooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {showAdvancedActions && !compactMode && (
        <div className="mt-3 flex items-center gap-3 pt-2">
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-red hover:text-dark-red transition-colors"
            onClick={() => onAddConditionToGroup(activeQuery.id)}
          >
            <Plus className="h-3 w-3" />
            Add condition
          </button>
          <span className="text-subtle-border">|</span>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-secondary-text hover:text-primary-text transition-colors"
            onClick={() => onAddGroupToGroup(activeQuery.id)}
          >
            <Plus className="h-3 w-3" />
            Add group
          </button>
        </div>
      )}
    </div>
  );
}
