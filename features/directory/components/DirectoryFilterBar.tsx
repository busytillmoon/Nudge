"use client";

import type { ReactNode } from "react";
import { SaveAudienceAction } from "@/features/audiences/components";
import type { AudienceFilterConfig } from "@/features/audiences/types";
import type { DirectoryFilterParams } from "../types";
import type * as Ttable from "@tanstack/react-table";
import { AccountTableToolbar, STANDARD_SORT_OPTIONS } from "@/components/account-table";
import type { SortOption, SearchCategory } from "@/components/account-table";

const TOOLBAR_SAVE_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text";

interface DirectoryFilterBarProps {
  filterConfig?: AudienceFilterConfig | null;
  mergedFilters?: DirectoryFilterParams;
  onProfessionChange: (profession: string) => void;
  onTagsChange: (tags: string) => void;
  onAssetClassChange: (assetClass: string) => void;
  onSearchChange: (search: string) => void;
  searchCategories?: readonly SearchCategory[];
  activeSearchCategory?: string;
  onSearchCategoryChange?: (categoryId: string) => void;
  onMegaEventChange: (megaEventId: string) => void;
  onEventChange: (eventId: string) => void;
  selectedProfession: string;
  selectedTags: string;
  selectedAssetClass: string;
  searchTerm: string;
  selectedMegaEvent: string;
  selectedEvent: string;
  className?: string;
  table?: Ttable.Table<unknown> | null;
  tableSummary?: ReactNode;
  filterPillsRow?: ReactNode;
  hideToolbarRow?: boolean;
}

export default function DirectoryFilterBar({
  filterConfig,
  mergedFilters,
  selectedProfession,
  selectedTags,
  selectedAssetClass,
  searchTerm,
  onSearchChange,
  searchCategories,
  activeSearchCategory,
  onSearchCategoryChange,
  selectedMegaEvent,
  selectedEvent,
  className,
  table,
  tableSummary,
  filterPillsRow,
  hideToolbarRow = false,
}: DirectoryFilterBarProps) {
  const hasActiveFilters =
    selectedProfession || selectedTags || selectedAssetClass || searchTerm || selectedMegaEvent || selectedEvent;
  const hasFilterConfig =
    filterConfig && Object.keys(filterConfig).some((key) => (filterConfig as Record<string, unknown>)[key]);
  const hasMergedFilters = Object.values(mergedFilters ?? {}).some((value) =>
    Array.isArray(value) ? value.length > 0 : Boolean(value)
  );
  const hasFiltersToSave = hasActiveFilters || !!hasFilterConfig || hasMergedFilters;

  // Map TanStack table sort state to our SortOption value
  const currentSort = table?.getState().sorting?.[0];
  const activeSortOption =
    STANDARD_SORT_OPTIONS.find(
      (option) =>
        option.columnId === currentSort?.id &&
        option.desc === (currentSort?.desc ?? true)
    ) ?? STANDARD_SORT_OPTIONS[0];

  const handleSortChange = (value: string) => {
    const selected = STANDARD_SORT_OPTIONS.find((option) => option.value === value);
    if (!selected) return;
    table?.setSorting([{ id: selected.columnId, desc: selected.desc }]);
  };

  const saveFilterConfig: AudienceFilterConfig = {
    source: "directory",
    ...((mergedFilters ?? {
      profession: selectedProfession || undefined,
      tags: selectedTags || undefined,
      asset_class: selectedAssetClass || undefined,
      handleSearchKey: searchTerm || undefined,
      megaEventId: selectedMegaEvent || undefined,
      eventId: selectedEvent || undefined,
    }) as AudienceFilterConfig),
  };

  return (
    <AccountTableToolbar
      filterPillsRow={filterPillsRow}
      tableSummary={tableSummary}
      searchTerm={searchTerm}
      onSearchChange={onSearchChange}
      searchCategories={searchCategories}
      activeSearchCategory={activeSearchCategory}
      onSearchCategoryChange={onSearchCategoryChange}
      sortOptions={STANDARD_SORT_OPTIONS as SortOption[]}
      currentSort={activeSortOption.value}
      onSortChange={handleSortChange}
      hideToolbarRow={hideToolbarRow}
      className={className}
      rightActions={
        hasFiltersToSave ? (
          <SaveAudienceAction
            defaultName="Web3 Directory"
            filterConfig={saveFilterConfig}
            dropdownAlign="center"
            trigger={
              <button
                type="button"
                className={TOOLBAR_SAVE_BUTTON_CLASS}
                aria-label="Save list"
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 bg-current"
                  style={{
                    maskImage: "url(/icons/square-and-arrow-down-fill.svg)",
                    WebkitMaskImage: "url(/icons/square-and-arrow-down-fill.svg)",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: "center",
                    WebkitMaskPosition: "center",
                    maskSize: "16px 16px",
                    WebkitMaskSize: "16px 16px",
                  }}
                />
              </button>
            }
          />
        ) : null
      }
    />
  );
}
