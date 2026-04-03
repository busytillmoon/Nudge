"use client";

import * as React from "react";
import { Loader2, Plus, X } from "@/components/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateAudience, useUpdateAudienceName } from "../api";
import type { AudienceFilterConfig } from "../types";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  DEFAULT_NUMERIC_OPERATORS,
  type FilterRule,
  type FilterTypeDef,
  type OperatorType,
} from "@/features/filter-builder";
import {
  audienceFilterConfigToRules,
  rulesToAudienceFilterConfig,
} from "../audienceFilterConfig";
import { MultiValueSelector } from "@/features/competitors/components/CommonFollowersTagFilter";
import { useAudienceFilterTypes } from "../useAudienceFilterTypes";

interface NewDynamicListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  shortId?: string;
  initialListName?: string;
  initialNotes?: string;
  initialFilterConfig?: AudienceFilterConfig | null;
  nameOnlyMode?: boolean;
}

const FILTER_CONFIG_META_KEYS = new Set(["source", "watchlist_short_id"]);
const OPERATOR_PLACEHOLDER = "__operator_placeholder__";

function hasMeaningfulValue(value: unknown): boolean {
  return typeof value === "string" ? value.trim().length > 0 : value != null;
}

function buildManagedFilterKeys(filterTypes: FilterTypeDef[]): Set<string> {
  const managedKeys = new Set<string>();

  for (const filterType of filterTypes) {
    if (filterType.valueType === "numeric") {
      managedKeys.add(`${filterType.operatorKey}_gte`);
      managedKeys.add(`${filterType.operatorKey}_lte`);
      continue;
    }

    managedKeys.add(filterType.operatorKey);

    for (const extra of filterType.managedKeys ?? []) {
      managedKeys.add(extra);
    }
  }

  return managedKeys;
}

function getPreservedFilterConfig(
  filterConfig: AudienceFilterConfig | null | undefined,
  managedKeys: Set<string>
): AudienceFilterConfig | undefined {
  if (!filterConfig) return undefined;

  const preservedEntries = Object.entries(filterConfig).filter(([key, value]) => {
    if (!hasMeaningfulValue(value)) return false;
    return FILTER_CONFIG_META_KEYS.has(key) || !managedKeys.has(key);
  });

  if (preservedEntries.length === 0) return undefined;
  return Object.fromEntries(preservedEntries) as AudienceFilterConfig;
}

function mergeFilterConfig(
  preservedConfig: AudienceFilterConfig | undefined,
  generatedConfig: AudienceFilterConfig
): AudienceFilterConfig | undefined {
  const mergedEntries = Object.entries({
    ...(preservedConfig ?? {}),
    ...generatedConfig,
  }).filter(([, value]) => hasMeaningfulValue(value));

  if (mergedEntries.length === 0) return undefined;
  return Object.fromEntries(mergedEntries) as AudienceFilterConfig;
}

function getDefaultOperator(filterType: FilterTypeDef): OperatorType | "" {
  if (filterType.valueType === "numeric") {
    return DEFAULT_NUMERIC_OPERATORS[0]?.value ?? "";
  }

  if (filterType.valueType === "text") {
    return "contains";
  }

  return "is";
}

function createDraftRule(filterType: FilterTypeDef): FilterRule {
  return {
    id: crypto.randomUUID(),
    filterTypeId: filterType.id,
    operator: getDefaultOperator(filterType),
    value: "",
    valueMax: undefined,
  };
}

interface DynamicFilterRuleEditorProps {
  filterType: FilterTypeDef;
  rule: FilterRule;
  disabled?: boolean;
  onChange: (updates: Partial<FilterRule>) => void;
  onRemove: () => void;
}

function DynamicFilterRuleEditor({
  filterType,
  rule,
  disabled = false,
  onChange,
  onRemove,
}: DynamicFilterRuleEditorProps) {
  const selectedValues = React.useMemo(
    () =>
      rule.value
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    [rule.value]
  );

  const excludeValues = React.useMemo(
    () =>
      (rule.valueMax ?? "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    [rule.valueMax]
  );

  const controlClassName =
    "h-10 rounded-full border-subtle-border bg-primary-card text-sm text-primary-text focus-visible:ring-red/40";

  let valueControl: React.ReactNode = null;

  if (filterType.valueType === "numeric") {
    const isRange = rule.operator === "between";

    valueControl = (
      <>
        <Select
          value={rule.operator || OPERATOR_PLACEHOLDER}
          onValueChange={(next) =>
            onChange({
              operator: next as OperatorType,
              valueMax: next === "between" ? rule.valueMax ?? "" : undefined,
            })
          }
          disabled={disabled}
        >
          <SelectTrigger className={cn("w-full sm:w-[156px]", controlClassName)}>
            <SelectValue placeholder="Operator" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={OPERATOR_PLACEHOLDER} disabled>
              Operator
            </SelectItem>
            {DEFAULT_NUMERIC_OPERATORS.map((operator) => (
              <SelectItem key={operator.value} value={operator.value}>
                {operator.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
          <Input
            value={rule.value}
            onChange={(event) => onChange({ value: event.target.value })}
            placeholder={isRange ? "Min" : filterType.valuePlaceholder || "Value"}
            className={cn("min-w-0 flex-1 px-4", controlClassName)}
            disabled={disabled}
          />
          {isRange ? (
            <Input
              value={rule.valueMax ?? ""}
              onChange={(event) => onChange({ valueMax: event.target.value })}
              placeholder="Max"
              className={cn("min-w-0 flex-1 px-4", controlClassName)}
              disabled={disabled}
            />
          ) : null}
        </div>
      </>
    );
  } else if (filterType.valueType === "text") {
    valueControl = (
      <>
        <div className="inline-flex h-10 shrink-0 items-center rounded-full border border-subtle-border bg-primary-card px-4 text-sm font-medium text-secondary-text">
          Contains
        </div>
        <Input
          value={rule.value}
          onChange={(event) => onChange({ value: event.target.value })}
          placeholder={filterType.valuePlaceholder || "Enter value"}
          className={cn("min-w-0 flex-1 px-4", controlClassName)}
          disabled={disabled}
        />
      </>
    );
  } else {
    const hasMatchMode = Boolean(filterType.hasMatchMode);
    const hasExclude = Boolean(filterType.excludeKey);

    valueControl = (
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <MultiValueSelector
          values={selectedValues}
          options={filterType.categoricalOptions ?? []}
          onChange={(nextValues) => onChange({ value: nextValues.join(",") })}
          placeholder={filterType.valuePlaceholder || "+ Select values"}
          showSelectedValues={false}
          disabled={disabled}
          disabledValues={excludeValues}
          className="min-w-0 space-y-0 w-full"
          triggerClassName={cn(
            "h-10 rounded-full border-subtle-border bg-primary-card px-4 text-sm font-medium text-primary-text hover:bg-primary-card w-full justify-start",
            disabled && "cursor-not-allowed opacity-50"
          )}
          contentClassName="rounded-2xl border-subtle-border bg-primary-card"
          commandClassName="bg-primary-card"
          commandInputClassName="bg-primary-card"
          itemClassName="text-sm"
        />
        {hasMatchMode ? (
        <div className="space-y-2">
          <div className="px-1 text-sm font-medium text-secondary-text">Match</div>
          <div className="flex items-center gap-4 px-1">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                className="h-3.5 w-3.5 accent-red"
                checked={rule.operator !== "includes_all"}
                onChange={() => onChange({ operator: "is" })}
                disabled={disabled}
              />
              <span className="text-sm text-primary-text">Any selected</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                className="h-3.5 w-3.5 accent-red"
                checked={rule.operator === "includes_all"}
                onChange={() => onChange({ operator: "includes_all" })}
                disabled={disabled}
              />
              <span className="text-sm text-primary-text">All selected</span>
            </label>
          </div>
        </div>
        ) : null}
        {hasExclude ? (
        <div className="space-y-2">
          <div className="px-1 text-sm font-medium text-secondary-text">Exclude (optional)</div>
          <MultiValueSelector
            values={excludeValues}
            options={filterType.categoricalOptions ?? []}
            onChange={(nextValues) =>
              onChange({ valueMax: nextValues.length > 0 ? nextValues.join(",") : undefined })
            }
            placeholder="+ Select values to exclude"
            showSelectedValues={false}
            showAllOption={false}
            disabled={disabled}
            disabledValues={selectedValues}
            className="min-w-0 space-y-0 w-full"
            triggerClassName={cn(
              "h-10 rounded-full border-subtle-border bg-primary-card px-4 text-sm font-medium text-primary-text hover:bg-primary-card w-full justify-start",
              disabled && "cursor-not-allowed opacity-50"
            )}
            contentClassName="rounded-2xl border-subtle-border bg-primary-card"
            commandClassName="bg-primary-card"
            commandInputClassName="bg-primary-card"
            itemClassName="text-sm"
          />
        </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-subtle-border bg-secondary-bg/25 p-4">
      <div className={cn("flex flex-col gap-3 sm:flex-row", (filterType.hasMatchMode || filterType.excludeKey) ? "sm:items-start" : "sm:items-center")}>
        <div className="inline-flex h-10 shrink-0 items-center rounded-full border border-subtle-border bg-primary-card px-4 text-sm font-semibold text-primary-text">
          {filterType.label}
        </div>

        <div className={cn("flex min-w-0 flex-1 flex-col gap-3", !filterType.hasMatchMode && !filterType.excludeKey && "sm:flex-row sm:items-center")}>
          {valueControl}
        </div>

        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-end rounded-full border border-subtle-border bg-primary-card text-secondary-text transition-colors hover:border-red/25 hover:bg-red/5 hover:text-red disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          aria-label={`Remove ${filterType.label} filter`}
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function NewDynamicListDialog({
  open,
  onOpenChange,
  onSuccess,
  shortId,
  initialListName = "",
  initialFilterConfig,
}: NewDynamicListDialogProps) {
  const isEditMode = Boolean(shortId);
  const filterTypes = useAudienceFilterTypes();
  const [listName, setListName] = React.useState(initialListName);
  const [draftRules, setDraftRules] = React.useState<FilterRule[]>([]);
  const createAudience = useCreateAudience();
  const updateAudience = useUpdateAudienceName();
  const { toast } = useToast();
  const isPending = createAudience.isPending || updateAudience.isPending;
  const previousOpenRef = React.useRef(false);

  const resetToInitialState = React.useCallback(() => {
    setListName(initialListName);
    setDraftRules(audienceFilterConfigToRules(initialFilterConfig, filterTypes));
  }, [filterTypes, initialFilterConfig, initialListName]);

  React.useEffect(() => {
    const isOpening = open && !previousOpenRef.current;
    previousOpenRef.current = open;

    if (!isOpening) return;
    resetToInitialState();
  }, [open, resetToInitialState]);

  const activeFilterTypeIds = React.useMemo(
    () => new Set(draftRules.map((rule) => rule.filterTypeId).filter(Boolean)),
    [draftRules]
  );
  const inactiveFilterTypes = React.useMemo(
    () => filterTypes.filter((filterType) => !activeFilterTypeIds.has(filterType.id)),
    [activeFilterTypeIds, filterTypes]
  );
  const managedFilterKeys = React.useMemo(
    () => buildManagedFilterKeys(filterTypes),
    [filterTypes]
  );
  const preservedFilterConfig = React.useMemo(
    () => getPreservedFilterConfig(initialFilterConfig, managedFilterKeys),
    [initialFilterConfig, managedFilterKeys]
  );
  const generatedFilterConfig = React.useMemo(
    () => rulesToAudienceFilterConfig(draftRules, filterTypes),
    [draftRules, filterTypes]
  );
  const submissionFilterConfig = React.useMemo(
    () => mergeFilterConfig(preservedFilterConfig, generatedFilterConfig),
    [generatedFilterConfig, preservedFilterConfig]
  );
  const canSubmit = isEditMode
    ? Boolean(listName.trim())
    : Boolean(listName.trim() && submissionFilterConfig);

  const handleAddFilter = (filterType: FilterTypeDef) => {
    setDraftRules((currentRules) => [...currentRules, createDraftRule(filterType)]);
  };

  const handleUpdateRule = (ruleId: string, updates: Partial<FilterRule>) => {
    setDraftRules((currentRules) =>
      currentRules.map((rule) =>
        rule.id === ruleId
          ? {
              ...rule,
              ...updates,
            }
          : rule
      )
    );
  };

  const handleRemoveRule = (ruleId: string) => {
    setDraftRules((currentRules) => currentRules.filter((rule) => rule.id !== ruleId));
  };

  const handleDone = async () => {
    if (!listName.trim()) return;
    if (!isEditMode && !submissionFilterConfig) {
      toast({
        title: "Add filters first",
        description: "Choose at least one filter before creating a dynamic list.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (isEditMode && shortId) {
        await updateAudience.mutateAsync({
          short_id: shortId,
          audience_name: listName.trim(),
          filter_config: initialFilterConfig ?? null,
        });
        toast({
          title: "List updated",
          description: "Your changes have been saved.",
        });
      } else {
        await createAudience.mutateAsync({
          audience_name: listName.trim(),
          type: "dynamic",
          filter_config: submissionFilterConfig,
        });
      }

      onSuccess?.();
      onOpenChange(false);
      setListName("");
      setDraftRules([]);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to save list. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    resetToInitialState();
  };

  const handleReset = () => {
    if (isEditMode) {
      resetToInitialState();
      return;
    }

    setListName("");
    setDraftRules([]);
  };

  const description = isEditMode
    ? "Update the list name. Existing filters stay unchanged."
    : "Name the list and define the filters before creating it.";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          handleClose();
          return;
        }
        onOpenChange(true);
      }}
    >
      <DialogContent
        bgBlur
        className={cn(
          "w-[95vw] max-w-2xl max-h-[85vh] bg-primary-card border-subtle-border text-primary-text p-0 gap-0 overflow-hidden rounded-2xl"
        )}
      >
        <DialogHeader className="px-6 py-5 border-b border-subtle-border">
          <DialogTitle className="text-xl font-semibold text-primary-text">
            {isEditMode ? "Edit Dynamic List" : "New Dynamic List"}
          </DialogTitle>
          <DialogDescription className="text-sm text-secondary-text">
            {description}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(85vh-168px)]">
          <div className="px-6 py-5 space-y-5">
            <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3">
              <label className="text-sm font-semibold text-primary-text">
                Name:
              </label>
              <Input
                placeholder="New dynamic list"
                value={listName}
                onChange={(event) => setListName(event.target.value)}
                className="h-11 rounded-2xl border-subtle-border bg-primary-card text-sm font-medium text-primary-text placeholder:text-sm placeholder:font-normal placeholder:text-tertiary-text focus-visible:ring-red/40"
                disabled={isPending}
              />
            </div>

            {!isEditMode ? (
              <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 pt-5 border-t border-subtle-border">
                <div className="pt-2 text-sm font-semibold text-primary-text">
                  Filters:
                </div>

                <div className="space-y-3">
                  {draftRules.length > 0 ? (
                    <div className="space-y-2">
                      {draftRules.map((rule) => {
                        const filterType = filterTypes.find(
                          (candidate) => candidate.id === rule.filterTypeId
                        );

                        if (!filterType) return null;

                        return (
                          <DynamicFilterRuleEditor
                            key={rule.id}
                            filterType={filterType}
                            rule={rule}
                            disabled={isPending}
                            onChange={(updates) => handleUpdateRule(rule.id, updates)}
                            onRemove={() => handleRemoveRule(rule.id)}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-4 py-1 text-sm text-secondary-text">
                      Select at least one filter to define this dynamic list.
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {inactiveFilterTypes.map((filterType) => (
                        <button
                          key={filterType.id}
                          type="button"
                          onClick={() => handleAddFilter(filterType)}
                          disabled={isPending}
                          className="inline-flex h-9 items-center gap-2 rounded-full border border-dashed border-subtle-border bg-primary-card px-3 text-sm font-medium text-secondary-text transition-colors hover:border-primary-text/15 hover:bg-secondary-bg hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Plus className="size-3.5" />
                          <span>{filterType.label}</span>
                        </button>
                      ))}
                      {inactiveFilterTypes.length === 0 ? (
                        <div className="rounded-full border border-subtle-border bg-secondary-bg/15 px-3 py-2 text-sm text-secondary-text">
                          All available filters are active.
                        </div>
                      ) : null}
                    </div>
                  </div>

                </div>
              </div>
            ) : null}
          </div>
        </ScrollArea>

        <div className="flex items-center justify-end gap-3 border-t border-subtle-border bg-secondary-bg/20 px-6 py-4">
          <Button
            type="button"
            variant="ghost"
            className="h-9"
            onClick={handleReset}
            disabled={isPending}
          >
            Clear
          </Button>
          <Button
            type="button"
            className="h-9 rounded-full px-5"
            onClick={handleDone}
            disabled={!canSubmit || isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isEditMode ? "Saving..." : "Creating..."}
              </>
            ) : isEditMode ? (
              "Update List"
            ) : (
              "Create List"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
