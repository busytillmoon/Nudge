"use client";

import { useState } from "react";
import { Check } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { FollowsAccount } from "./CommonFollowersTagFilter";
import { FollowsAccountSearch } from "./CommonFollowersTagFilter";

type FilterOption = {
  value: string;
  label: string;
};

interface TabbedIncludeExcludeFilterProps {
  /** Include values */
  includeValues: string[];
  /** Exclude values */
  excludeValues: string[];
  /** Available options to choose from */
  options: FilterOption[];
  /** Match mode for include: "any" or "all" */
  includeMode: "any" | "all";
  /** Whether to show the All/Any match mode toggle */
  hasMatchMode?: boolean;
  /** Whether exclude tab is available */
  hasExclude?: boolean;
  /** Called when include values change */
  onIncludeChange: (values: string[]) => void;
  /** Called when exclude values change */
  onExcludeChange: (values: string[]) => void;
  /** Called when include mode changes */
  onIncludeModeChange: (mode: "any" | "all") => void;
  /** Called when Clear is pressed */
  onClear: () => void;
  /** Called when Apply is pressed */
  onApply: () => void;
  /** Style classes */
  secondaryButtonClass?: string;
  primaryButtonClass?: string;
  actionsClass?: string;
  /** For the "follows" field variant with account search */
  isFollowsField?: boolean;
  followsIncludeAccounts?: FollowsAccount[];
  followsExcludeAccounts?: FollowsAccount[];
  onFollowsIncludeChange?: (accounts: FollowsAccount[]) => void;
  onFollowsExcludeChange?: (accounts: FollowsAccount[]) => void;
}

const TAB_CLASS =
  "cursor-pointer flex-1 rounded-full px-2 py-1 text-[12px] font-body font-semibold leading-3 text-center transition-colors";
const TAB_ACTIVE_CLASS = "bg-primary-text text-primary-bg";
const TAB_INACTIVE_CLASS = "text-tertiary-text hover:text-secondary-text";

const ITEM_CLASS =
  "flex w-full items-center justify-between rounded-[16px] px-3 py-2 text-left text-[13px] font-body font-medium leading-4 text-secondary-text transition-colors cursor-pointer hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] hover:text-primary-text";

export function TabbedIncludeExcludeFilter({
  includeValues,
  excludeValues,
  options,
  includeMode,
  hasMatchMode = false,
  hasExclude = true,
  onIncludeChange,
  onExcludeChange,
  onIncludeModeChange,
  onClear,
  onApply,
  secondaryButtonClass,
  primaryButtonClass,
  actionsClass,
  isFollowsField = false,
  followsIncludeAccounts = [],
  followsExcludeAccounts = [],
  onFollowsIncludeChange,
  onFollowsExcludeChange,
}: TabbedIncludeExcludeFilterProps) {
  const [activeTab, setActiveTab] = useState<"include" | "exclude">("include");

  const toggleInclude = (value: string) => {
    if (includeValues.includes(value)) {
      onIncludeChange(includeValues.filter((v) => v !== value));
    } else {
      onIncludeChange([...includeValues, value]);
    }
  };

  const toggleExclude = (value: string) => {
    if (excludeValues.includes(value)) {
      onExcludeChange(excludeValues.filter((v) => v !== value));
    } else {
      onExcludeChange([...excludeValues, value]);
    }
  };

  return (
    <div className="space-y-4 pt-2 px-2">
      {/* Tabs */}
      {hasExclude ? (
        <div className="flex items-center gap-0.5 rounded-full bg-secondary-bg p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("include")}
            className={cn(TAB_CLASS, activeTab === "include" ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS)}
          >
            Include
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("exclude")}
            className={cn(TAB_CLASS, activeTab === "exclude" ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS)}
          >
            Exclude
          </button>
        </div>
      ) : null}

      {/* Include tab content */}
      {activeTab === "include" ? (
        <div className="space-y-3">
          {/* All/Any toggle — only on include tab */}
          {hasMatchMode ? (
            <div className="flex items-center gap-4 px-1">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  className="h-3.5 w-3.5 accent-red"
                  checked={includeMode === "all"}
                  onChange={() => onIncludeModeChange("all")}
                />
                <span className="text-[13px] font-body font-medium leading-4 text-primary-text">
                  All
                </span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  className="h-3.5 w-3.5 accent-red"
                  checked={includeMode !== "all"}
                  onChange={() => onIncludeModeChange("any")}
                />
                <span className="text-[13px] font-body font-medium leading-4 text-primary-text">
                  Any
                </span>
              </label>
            </div>
          ) : null}

          {/* Include list */}
          {isFollowsField ? (
            <FollowsAccountSearch
              values={followsIncludeAccounts}
              onChange={(accounts) => onFollowsIncludeChange?.(accounts)}
              disabledHandles={followsExcludeAccounts.map((a) => a.handle.toLowerCase())}
              placeholder="Search accounts…"
            />
          ) : (
            <div className="max-h-[240px] overflow-y-auto rounded-lg">
              {options.map((option) => {
                const selected = includeValues.includes(option.value);
                const disabledByExclude = excludeValues.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => !disabledByExclude && toggleInclude(option.value)}
                    disabled={disabledByExclude}
                    className={cn(
                      ITEM_CLASS,
                      selected && "bg-red/10 text-red font-semibold",
                      disabledByExclude && "opacity-40 cursor-not-allowed hover:bg-transparent"
                    )}
                  >
                    <span>{option.label}</span>
                    {selected ? <Check className="h-4 w-4 text-red stroke-[3] shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Exclude tab content */}
      {activeTab === "exclude" ? (
        <div className="space-y-3">
          {isFollowsField ? (
            <FollowsAccountSearch
              values={followsExcludeAccounts}
              onChange={(accounts) => onFollowsExcludeChange?.(accounts)}
              disabledHandles={followsIncludeAccounts.map((a) => a.handle.toLowerCase())}
              placeholder="Search accounts to exclude…"
            />
          ) : (
            <div className="max-h-[240px] overflow-y-auto rounded-lg">
              {options.map((option) => {
                const selected = excludeValues.includes(option.value);
                const disabledByInclude = includeValues.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => !disabledByInclude && toggleExclude(option.value)}
                    disabled={disabledByInclude}
                    className={cn(
                      ITEM_CLASS,
                      selected && "bg-red/10 text-red font-semibold",
                      disabledByInclude && "opacity-40 cursor-not-allowed hover:bg-transparent"
                    )}
                  >
                    <span>{option.label}</span>
                    {selected ? <Check className="h-4 w-4 text-red stroke-[3] shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Actions */}
      <div className={actionsClass ?? "flex w-full items-center justify-end gap-2"}>
        <button
          type="button"
          onClick={onClear}
          className={secondaryButtonClass ?? "inline-flex h-[28px] items-center rounded-full border border-neutral-border px-4 text-[13px] font-body font-semibold leading-4 text-secondary-text transition-colors hover:bg-primary-bg hover:text-primary-text"}
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onApply}
          className={primaryButtonClass ?? "inline-flex h-[28px] items-center rounded-full bg-primary-text px-4 text-[13px] font-body font-semibold leading-4 text-primary-bg transition-opacity hover:opacity-90"}
        >
          Apply
        </button>
      </div>
    </div>
  );
}
