"use client";

import * as React from "react";
import { CalendarIcon, GripVertical, Minus, Plus, Trash2 } from "@/components/icons";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { FilterSuggestionInput } from "@/components/ui/filter-suggestion-input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MultiValueSelector } from "@/features/competitors/components/CommonFollowersTagFilter";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  getNumericInputSuggestions,
  getTextInputSuggestions,
} from "@/lib/filter-suggestions";
import type {
  FilterConditionNode,
  FilterTypeDef,
  LogicalJoin,
  OperatorOption,
  OperatorType,
} from "./types";
import {
  DEFAULT_BOOLEAN_OPERATORS,
  DEFAULT_CATEGORICAL_OPERATORS,
  DEFAULT_DATE_OPERATORS,
  DEFAULT_JOIN_OPTIONS,
  DEFAULT_NUMERIC_OPERATORS,
  DEFAULT_TEXT_OPERATORS,
} from "./constants";

const JOIN_PLACEHOLDER = "__join_placeholder__";
const FIELD_PLACEHOLDER = "__field_placeholder__";
const OPERATOR_PLACEHOLDER = "__operator_placeholder__";
const VALUE_PLACEHOLDER = "__value_placeholder__";

const parseDateValue = (value: string): Date | undefined => {
  if (!value) return undefined;
  const normalized = new Date(`${value}T00:00:00`);
  return Number.isNaN(normalized.getTime()) ? undefined : normalized;
};

const formatDateValue = (value: string): string => {
  const parsed = parseDateValue(value);
  if (!parsed) return "Pick a date";
  return format(parsed, "dd/MM/yy");
};

export interface FilterRuleRowProps {
  condition: FilterConditionNode;
  filterTypes: FilterTypeDef[];
  usedFilterTypeIds: string[];
  isFirstInGroup: boolean;
  groupDepth: number;
  onUpdate: (updates: Partial<FilterConditionNode>) => void;
  onRemove: () => void;
  onAddSiblingCondition: () => void;
  onAddSiblingGroup: () => void;
  showBranchGuide?: boolean;
  metricPlaceholder?: string;
  operatorPlaceholder?: string;
  valuePlaceholder?: string;
  numericOperators?: OperatorOption[];
  hideJoinControl?: boolean;
  showInlineAddRemove?: boolean;
  /** Tree-style colored pills mode (like the advanced filter reference) */
  treeMode?: boolean;
}

export function FilterRuleRow({
  condition,
  filterTypes,
  usedFilterTypeIds,
  isFirstInGroup,
  groupDepth,
  onUpdate,
  onRemove,
  onAddSiblingCondition,
  showBranchGuide = false,
  metricPlaceholder = "Column",
  operatorPlaceholder = "Operator",
  valuePlaceholder = "Value",
  numericOperators = DEFAULT_NUMERIC_OPERATORS,
  hideJoinControl = false,
  showInlineAddRemove = false,
  treeMode = false,
}: FilterRuleRowProps) {
  const def = filterTypes.find((f) => f.id === condition.filterTypeId);
  const isNumeric = def?.valueType === "numeric";
  const isBetween = condition.operator === "between";
  const isCompactRule = hideJoinControl && showInlineAddRemove;
  const controlHeightClass = treeMode ? "h-8" : isCompactRule ? "h-8" : "h-10";

  const operators = React.useMemo(() => {
    if (!def) return [];
    if (def.operators?.length) return def.operators;

    switch (def.valueType) {
      case "numeric":
        return numericOperators;
      case "text":
        return DEFAULT_TEXT_OPERATORS;
      case "date":
        return DEFAULT_DATE_OPERATORS;
      case "boolean":
        return DEFAULT_BOOLEAN_OPERATORS;
      case "categorical":
      default:
        return DEFAULT_CATEGORICAL_OPERATORS;
    }
  }, [def, numericOperators]);

  const valueInput = (() => {
    if (!def) {
      return (
        <Input
          placeholder={valuePlaceholder}
          disabled
          className={cn(
            "w-full border opacity-50 cursor-not-allowed",
            treeMode
              ? "h-8 rounded-lg border-neutral-200 bg-white text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
              : cn("bg-secondary-bg border-subtle-border", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl")
          )}
        />
      );
    }

    if (def.valueType === "categorical" && def.categoricalOptions) {
      const selectedValues = condition.value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      return (
        <MultiValueSelector
          values={selectedValues}
          options={def.categoricalOptions}
          onChange={(nextValues) => onUpdate({ value: nextValues.join(",") })}
          disabled={!condition.operator}
          placeholder={def.valuePlaceholder || valuePlaceholder}
          showSelectedValues={false}
          maxVisibleTriggerValues={1}
          className="w-full space-y-0"
          triggerClassName={cn(
            "w-full",
            treeMode
              ? "h-8 rounded-lg border-neutral-200 bg-white px-3 text-sm font-medium focus-visible:ring-0 focus-visible:ring-offset-0"
              : cn(
                  "bg-secondary-bg border-subtle-border",
                  controlHeightClass,
                  isCompactRule ? "rounded-lg" : "rounded-xl"
                )
          )}
          contentClassName={cn(
            treeMode && "rounded-xl border-neutral-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.12)]"
          )}
          commandClassName={cn(treeMode && "bg-white")}
          commandInputClassName={cn(treeMode && "bg-white")}
          itemClassName={cn(treeMode && "text-sm")}
        />
      );
    }

    if (def.valueType === "boolean") {
      return (
        <Select
          value={condition.value || VALUE_PLACEHOLDER}
          onValueChange={(next) => {
            if (next === VALUE_PLACEHOLDER) return;
            onUpdate({ value: next });
          }}
          disabled={!condition.operator}
        >
          <SelectTrigger
            className={cn(
              "w-full",
              treeMode
                ? "h-8 rounded-lg border-neutral-200 bg-white text-sm font-medium focus:ring-0 focus:ring-offset-0"
                : cn("bg-secondary-bg border-subtle-border", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl"),
              !condition.operator && "opacity-50 cursor-not-allowed"
            )}
          >
            <SelectValue placeholder={valuePlaceholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={VALUE_PLACEHOLDER} disabled>
              {valuePlaceholder}
            </SelectItem>
            <SelectItem value="true">True</SelectItem>
            <SelectItem value="false">False</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    if (def.valueType === "date") {
      const selectedDate = parseDateValue(condition.value);

      return (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              className={cn(
                "w-full justify-between font-normal",
                treeMode
                  ? "h-8 rounded-lg border-neutral-200 bg-white text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  : cn("border-subtle-border bg-secondary-bg", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl"),
                !condition.operator && "opacity-50 cursor-not-allowed"
              )}
              disabled={!condition.operator}
            >
              <span>{formatDateValue(condition.value)}</span>
              <CalendarIcon className="size-4 text-tertiary-text" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(nextDate) => {
                if (!nextDate) return;
                onUpdate({ value: format(nextDate, "yyyy-MM-dd") });
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      );
    }

    if (isNumeric && isBetween) {
      return (
        <div className="grid grid-cols-2 gap-1.5 w-full">
          <FilterSuggestionInput
            inputMode="decimal"
            placeholder="Min"
            value={condition.value}
            onValueChange={(nextValue) => onUpdate({ value: nextValue })}
            suggestions={getNumericInputSuggestions({
              fieldId: def.id,
              label: def.label,
              placeholder: def.valuePlaceholder,
            })}
            className={cn(
              treeMode
                ? "h-8 rounded-lg border-neutral-200 bg-white text-sm font-medium focus-visible:ring-0 focus-visible:ring-offset-0"
                : cn("bg-secondary-bg border-subtle-border", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl"),
              !condition.operator && "opacity-50 cursor-not-allowed"
            )}
            disabled={!condition.operator}
          />
          <FilterSuggestionInput
            inputMode="decimal"
            placeholder="Max"
            value={condition.valueMax || ""}
            onValueChange={(nextValue) => onUpdate({ valueMax: nextValue })}
            suggestions={getNumericInputSuggestions({
              fieldId: def.id,
              label: def.label,
              placeholder: def.valuePlaceholder,
            })}
            className={cn(
              treeMode
                ? "h-8 rounded-lg border-neutral-200 bg-white text-sm font-medium focus-visible:ring-0 focus-visible:ring-offset-0"
                : cn("bg-secondary-bg border-subtle-border", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl"),
              !condition.operator && "opacity-50 cursor-not-allowed"
            )}
            disabled={!condition.operator}
          />
        </div>
      );
    }

    return isNumeric || def.valueType === "text" ? (
      <FilterSuggestionInput
        inputMode={isNumeric ? "decimal" : undefined}
        placeholder={def.valuePlaceholder || valuePlaceholder}
        value={condition.value}
        onValueChange={(nextValue) => onUpdate({ value: nextValue })}
        suggestions={
          isNumeric
            ? getNumericInputSuggestions({
                fieldId: def.id,
                label: def.label,
                placeholder: def.valuePlaceholder,
              })
            : getTextInputSuggestions({
                fieldId: def.id,
                label: def.label,
                placeholder: def.valuePlaceholder,
              })
        }
        className={cn(
          "w-full",
          treeMode
            ? "h-8 rounded-lg border-neutral-200 bg-white text-sm font-medium focus-visible:ring-0 focus-visible:ring-offset-0"
            : cn("bg-secondary-bg border-subtle-border", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl"),
          !condition.operator && "opacity-50 cursor-not-allowed"
        )}
        disabled={!condition.operator}
      />
    ) : (
      <Input
        inputMode={isNumeric ? "decimal" : undefined}
        placeholder={def.valuePlaceholder || valuePlaceholder}
        value={condition.value}
        onChange={(event) => onUpdate({ value: event.target.value })}
        className={cn(
          "w-full",
          treeMode
            ? "h-8 rounded-lg border-neutral-200 bg-white text-sm font-medium focus-visible:ring-0 focus-visible:ring-offset-0"
            : cn("bg-secondary-bg border-subtle-border", controlHeightClass, isCompactRule ? "rounded-lg" : "rounded-xl"),
          !condition.operator && "opacity-50 cursor-not-allowed"
        )}
        disabled={!condition.operator}
      />
    );
  })();

  /* ── Tree-mode layout (colored pills, drag handle, +/−) ── */
  if (treeMode) {
    return (
      <div className="flex w-full items-center gap-2">
        {/* drag handle */}
        <span className="shrink-0 cursor-grab text-neutral-400 hover:text-neutral-600 transition-colors">
          <GripVertical className="size-4" />
        </span>

        {/* field selector – green pill */}
        <Select
          value={condition.filterTypeId || FIELD_PLACEHOLDER}
          onValueChange={(next) => {
            if (next === FIELD_PLACEHOLDER) return;
            const nextDef = filterTypes.find((item) => item.id === next);
            const defaultOperator = (() => {
              if (!nextDef) return "";
              if (nextDef.operators?.length) {
                return nextDef.operators[0]?.value || "";
              }
              switch (nextDef.valueType) {
                case "numeric":
                  return numericOperators[0]?.value || "";
                case "text":
                  return DEFAULT_TEXT_OPERATORS[0]?.value || "";
                case "date":
                  return DEFAULT_DATE_OPERATORS[0]?.value || "";
                case "boolean":
                  return DEFAULT_BOOLEAN_OPERATORS[0]?.value || "";
                case "categorical":
                default:
                  return DEFAULT_CATEGORICAL_OPERATORS[0]?.value || "";
              }
            })();
            onUpdate({ filterTypeId: next, operator: defaultOperator, value: "", valueMax: undefined });
          }}
        >
          <SelectTrigger
            className={cn(
              "h-8 min-w-[110px] max-w-[160px] rounded-lg border text-sm font-semibold transition-colors focus:ring-0 focus:ring-offset-0",
              condition.filterTypeId
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                : "bg-white border-neutral-200 text-neutral-400"
            )}
          >
            <SelectValue placeholder={metricPlaceholder} />
            <svg className="ml-1 size-3 shrink-0 opacity-60" viewBox="0 0 12 12" fill="none"><path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={FIELD_PLACEHOLDER} disabled>
              {metricPlaceholder}
            </SelectItem>
            {filterTypes.map((filterType) => {
              const isUsed = usedFilterTypeIds.includes(filterType.id);
              return (
                <SelectItem key={filterType.id} value={filterType.id} disabled={isUsed} showCheckIcon={false}>
                  {filterType.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        {/* operator selector – orange pill */}
        <Select
          value={condition.operator || OPERATOR_PLACEHOLDER}
          onValueChange={(next) => {
            if (next === OPERATOR_PLACEHOLDER) return;
            onUpdate({ operator: next as OperatorType, value: "", valueMax: undefined });
          }}
          disabled={!condition.filterTypeId}
        >
          <SelectTrigger
            className={cn(
              "h-8 min-w-[100px] max-w-[160px] rounded-lg border text-sm font-semibold transition-colors focus:ring-0 focus:ring-offset-0",
              condition.operator
                ? "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
                : "bg-white border-neutral-200 text-neutral-400",
              !condition.filterTypeId && "opacity-50 cursor-not-allowed"
            )}
          >
            <SelectValue placeholder={operatorPlaceholder} />
            <svg className="ml-1 size-3 shrink-0 opacity-60" viewBox="0 0 12 12" fill="none"><path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={OPERATOR_PLACEHOLDER} disabled>
              {operatorPlaceholder}
            </SelectItem>
            {operators.map((operator) => (
              <SelectItem key={operator.value} value={operator.value}>
                {operator.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* value input – neutral */}
        <div className="min-w-[100px] max-w-[240px] flex-1">{valueInput}</div>

        {/* +/− controls */}
        <div className="ml-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-subtle-border bg-primary-card text-secondary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
            onClick={onAddSiblingCondition}
            title="Add condition"
            aria-label="Add condition"
          >
            <Plus className="size-3.5" />
          </button>
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-subtle-border bg-primary-card text-secondary-text transition-colors hover:border-red/25 hover:bg-red/5 hover:text-red"
            onClick={onRemove}
            title="Remove condition"
            aria-label="Remove condition"
          >
            <Minus className="size-3.5" />
          </button>
        </div>
      </div>
    );
  }

  /* ── Default (legacy) layout ── */
  return (
    <div className="relative">
      {showBranchGuide && (
        <span
          className="absolute border-l border-subtle-border"
          style={{ left: `${groupDepth * 18 - 10}px`, top: "-14px", height: "58px" }}
          aria-hidden
        />
      )}
      <div className="flex w-full items-center gap-1.5">
        {!hideJoinControl && (
          <div className="w-[92px] shrink-0">
            {isFirstInGroup ? (
              <div className="h-10 rounded-lg border border-subtle-border bg-secondary-bg px-3 text-sm font-medium text-primary-text flex items-center">
                Where
              </div>
            ) : (
              <Select
                value={condition.joinWithPrev || "and"}
                onValueChange={(next) => onUpdate({ joinWithPrev: next as LogicalJoin })}
              >
                <SelectTrigger className="h-10 bg-secondary-bg border-subtle-border">
                  <SelectValue placeholder="AND/OR" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={JOIN_PLACEHOLDER} disabled>
                    AND/OR
                  </SelectItem>
                  {DEFAULT_JOIN_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}

        <Select
          value={condition.filterTypeId || FIELD_PLACEHOLDER}
          onValueChange={(next) => {
            if (next === FIELD_PLACEHOLDER) return;
            const nextDef = filterTypes.find((item) => item.id === next);
            const defaultOperator = (() => {
              if (!nextDef) return "";
              if (nextDef.operators?.length) {
                return nextDef.operators[0]?.value || "";
              }
              switch (nextDef.valueType) {
                case "numeric":
                  return numericOperators[0]?.value || "";
                case "text":
                  return DEFAULT_TEXT_OPERATORS[0]?.value || "";
                case "date":
                  return DEFAULT_DATE_OPERATORS[0]?.value || "";
                case "boolean":
                  return DEFAULT_BOOLEAN_OPERATORS[0]?.value || "";
                case "categorical":
                default:
                  return DEFAULT_CATEGORICAL_OPERATORS[0]?.value || "";
              }
            })();

            onUpdate({
              filterTypeId: next,
              operator: defaultOperator,
              value: "",
              valueMax: undefined,
            });
          }}
        >
          <SelectTrigger
            className={cn(
              "min-w-[180px] max-w-[220px] bg-secondary-bg border-subtle-border",
              controlHeightClass,
              hideJoinControl && (isCompactRule ? "min-w-[180px] max-w-[220px]" : "min-w-[220px] max-w-[260px]"),
              isCompactRule ? "rounded-lg" : "rounded-xl",
              !condition.filterTypeId && "text-tertiary-text"
            )}
          >
            <SelectValue placeholder={metricPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={FIELD_PLACEHOLDER} disabled>
              {metricPlaceholder}
            </SelectItem>
            {filterTypes.map((filterType) => {
              const isUsed = usedFilterTypeIds.includes(filterType.id);
              return (
                <SelectItem
                  key={filterType.id}
                  value={filterType.id}
                  disabled={isUsed}
                  showCheckIcon={false}
                >
                  {filterType.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        <Select
          value={condition.operator || OPERATOR_PLACEHOLDER}
          onValueChange={(next) => {
            if (next === OPERATOR_PLACEHOLDER) return;
            onUpdate({ operator: next as OperatorType, value: "", valueMax: undefined });
          }}
          disabled={!condition.filterTypeId}
        >
          <SelectTrigger
            className={cn(
              "bg-secondary-bg border-subtle-border",
              controlHeightClass,
              isCompactRule ? "w-[138px] rounded-lg" : "w-[160px] rounded-xl",
              !condition.filterTypeId && "opacity-50 cursor-not-allowed"
            )}
          >
            <SelectValue placeholder={operatorPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={OPERATOR_PLACEHOLDER} disabled>
              {operatorPlaceholder}
            </SelectItem>
            {operators.map((operator) => (
              <SelectItem key={operator.value} value={operator.value}>
                {operator.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="min-w-[220px] flex-1">{valueInput}</div>

        {showInlineAddRemove ? (
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="tertiary"
              size="icon-sm"
              className="h-8 w-8 rounded-full border border-subtle-border bg-secondary-bg text-primary-text hover:bg-tertiary-bg transition-colors"
              onClick={onRemove}
              title="Remove condition"
            >
              <Minus className="size-[15px]" />
            </Button>
            <Button
              type="button"
              variant="tertiary"
              size="icon-sm"
              className="h-8 w-8 rounded-full border border-subtle-border bg-secondary-bg text-primary-text hover:bg-tertiary-bg transition-colors"
              onClick={onAddSiblingCondition}
              title="Add condition"
            >
              <Plus className="size-[15px]" />
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="tertiary"
            size="icon-sm"
            className="shrink-0 rounded-lg text-tertiary-text hover:text-red hover:bg-red/5 transition-colors"
            onClick={onRemove}
            title="Delete condition"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
