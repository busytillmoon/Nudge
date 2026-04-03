"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import Dropdown from "@/components/dropdown-2";
import { ArrowUpDown, Search, X } from "@/components/icons";
import type { SortOption } from "./types";

// ─── Search category types ─────────────────────────────────────────────────────

export interface SearchCategory {
  id: string;
  label: string;
}

// ─── Shared CSS class constants ─────────────────────────────────────────────────

const TOOLBAR_SEARCH_CLASS =
  "table-chip relative flex h-8 items-center overflow-hidden rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-[width,padding,background-color,border-color,box-shadow] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--table-chip-border)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] focus-within:ring-1 focus-within:ring-secondary-text/50";

const TOOLBAR_SORT_BUTTON_CLASS =
  "table-chip rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-[13px] font-body font-medium text-secondary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";

// ─── Component ──────────────────────────────────────────────────────────────────

export interface AccountTableToolbarProps {
  /** Row of filter pill dropdowns (entity type, audience size, narratives, tags, + Add Filter) */
  filterPillsRow?: ReactNode;
  /** Summary: "X accounts • Y filters applied" — rendered left-aligned in toolbar */
  tableSummary?: ReactNode;
  /** Controlled search value */
  searchTerm?: string;
  /** Callback when search changes */
  onSearchChange?: (value: string) => void;
  /** Optional search categories for Finder-style category picker (e.g. Name, Bio) */
  searchCategories?: readonly SearchCategory[];
  /** Currently active search category id */
  activeSearchCategory?: string;
  /** Callback when search category changes */
  onSearchCategoryChange?: (categoryId: string) => void;
  /** Sort preset options shown in dropdown */
  sortOptions?: SortOption[];
  /** Current sort value (matches SortOption.value) */
  currentSort?: string;
  /** Callback when sort changes */
  onSortChange?: (value: string) => void;
  /** Buttons placed right of sort (save, share, column visibility, etc.) */
  rightActions?: ReactNode;
  /** Hide the entire toolbar row (search/sort/summary) */
  hideToolbarRow?: boolean;
  /** Additional className for wrapper */
  className?: string;
}

export default function AccountTableToolbar({
  filterPillsRow,
  tableSummary,
  searchTerm = "",
  onSearchChange,
  searchCategories,
  activeSearchCategory,
  onSearchCategoryChange,
  sortOptions,
  currentSort,
  onSortChange,
  rightActions,
  hideToolbarRow = false,
  className,
}: AccountTableToolbarProps) {
  const [searchExpanded, setSearchExpanded] = useState(Boolean(searchTerm.trim()));
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasCategories = searchCategories && searchCategories.length > 0 && onSearchCategoryChange;
  const committedCategory = hasCategories
    ? searchCategories.find((c) => c.id === activeSearchCategory) ?? null
    : null;
  const isCommitted = Boolean(committedCategory && searchTerm.trim());

  const hasSearchValue = Boolean(searchTerm.trim());
  const isSearchExpanded = searchExpanded || hasSearchValue;

  // Auto-focus search when expanded
  useEffect(() => {
    if (!isSearchExpanded) return;
    const timeoutId = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 140);
    return () => window.clearTimeout(timeoutId);
  }, [isSearchExpanded]);

  // Close search on outside click (if empty)
  useEffect(() => {
    if (!isSearchExpanded) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        if (!hasSearchValue) setSearchExpanded(false);
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [hasSearchValue, isSearchExpanded]);

  // Show suggestions while typing (only when categories are configured and search is not committed)
  useEffect(() => {
    if (hasCategories && hasSearchValue && !isCommitted) {
      setShowSuggestions(true);
      setSuggestionIndex(0);
    } else {
      setShowSuggestions(false);
    }
  }, [searchTerm, hasCategories, hasSearchValue, isCommitted]);

  const commitSearch = (categoryId: string) => {
    if (!onSearchCategoryChange || !searchTerm.trim()) return;
    onSearchCategoryChange(categoryId);
    setShowSuggestions(false);
    searchInputRef.current?.blur();
  };

  const clearSearch = () => {
    onSearchChange?.("");
    onSearchCategoryChange?.("");
    setSearchExpanded(false);
    setShowSuggestions(false);
  };

  const activeSortValue = currentSort ?? sortOptions?.[0]?.value ?? "";

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {filterPillsRow}

      {!hideToolbarRow ? (
        <div
          data-testid="account-table-toolbar-row"
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 sm:flex sm:flex-wrap sm:items-center"
        >
          {/* Summary (left) */}
          {tableSummary ? (
            <div
              className="inline-flex min-h-8 min-w-0 origin-left items-center whitespace-nowrap !text-[13px] !font-normal text-secondary-text [transform:scale(0.92)] sm:[transform:none]"
              style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
            >
              {tableSummary}
            </div>
          ) : (
            <div className="inline-flex min-h-8 items-center text-sm text-tertiary-text" />
          )}

          {/* Spacer */}
          <div className="hidden min-w-4 flex-1 sm:block" />

          {/* Actions (right) */}
          <div
            data-testid="account-table-toolbar-actions"
            className="flex shrink-0 items-center justify-self-end gap-2"
          >
            {/* Expandable search */}
            {onSearchChange && (
              <div ref={searchContainerRef} className="relative">
                <div
                  className={cn(
                    TOOLBAR_SEARCH_CLASS,
                    isSearchExpanded ? "w-[220px] px-1.5 sm:w-[280px]" : "w-8 px-0"
                  )}
                  onClick={() => {
                    if (isSearchExpanded) {
                      searchInputRef.current?.focus();
                    }
                  }}
                >
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSearchExpanded(true);
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors duration-300 hover:text-primary-text"
                    aria-label={isSearchExpanded ? "Focus account search" : "Open account search"}
                    aria-expanded={isSearchExpanded}
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>

                  {/* Committed search chip (Finder-style token) */}
                  {isCommitted && committedCategory ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-light-primary/10 px-1.5 py-0.5 text-[12px] font-medium leading-tight text-light-primary dark:bg-light-primary/20">
                      <span className="opacity-70">{committedCategory.label}:</span>
                      <span>{searchTerm}</span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          clearSearch();
                        }}
                        className="ml-0.5 inline-flex items-center justify-center rounded-full text-light-primary/60 hover:text-light-primary"
                        aria-label="Clear search"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : (
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search accounts..."
                      value={searchTerm}
                      onChange={(event) => onSearchChange(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          clearSearch();
                          return;
                        }
                        if (hasCategories && showSuggestions && searchCategories.length > 0) {
                          if (event.key === "ArrowDown") {
                            event.preventDefault();
                            setSuggestionIndex((i) => Math.min(i + 1, searchCategories.length - 1));
                            return;
                          }
                          if (event.key === "ArrowUp") {
                            event.preventDefault();
                            setSuggestionIndex((i) => Math.max(i - 1, 0));
                            return;
                          }
                          if (event.key === "Enter") {
                            event.preventDefault();
                            commitSearch(searchCategories[suggestionIndex].id);
                            return;
                          }
                        }
                      }}
                      onFocus={() => {
                        if (hasCategories && hasSearchValue && !isCommitted) {
                          setShowSuggestions(true);
                        }
                      }}
                      className={cn(
                        "min-w-0 flex-1 border-none bg-transparent text-[13px] text-primary-text outline-none transition-[opacity,transform] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] placeholder:text-tertiary-text",
                        isSearchExpanded
                          ? "translate-x-0 opacity-100 delay-100"
                          : "pointer-events-none -translate-x-2 opacity-0 delay-0"
                      )}
                      aria-label="Search accounts"
                    />
                  )}

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      clearSearch();
                    }}
                    className={cn(
                      "inline-flex h-6 shrink-0 items-center justify-center overflow-hidden rounded-full text-tertiary-text transition-[width,opacity,transform,color,margin] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:text-primary-text",
                      isSearchExpanded && hasSearchValue && !isCommitted
                        ? "ml-1 w-6 scale-100 opacity-100"
                        : "ml-0 w-0 scale-75 opacity-0 pointer-events-none"
                    )}
                    aria-label="Clear account search"
                    tabIndex={isSearchExpanded && hasSearchValue ? 0 : -1}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Finder-style suggestions dropdown (outside overflow-hidden pill) */}
                {showSuggestions && hasCategories && searchCategories.length > 0 && (
                  <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-[220px] overflow-hidden rounded-xl border border-[var(--table-chip-border)] bg-[var(--primary-bg)] py-1 shadow-lg">
                    <div className="px-3 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wide text-tertiary-text">
                      Accounts
                    </div>
                    {searchCategories.map((cat, i) => (
                      <button
                        key={cat.id}
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          commitSearch(cat.id);
                        }}
                        onMouseEnter={() => setSuggestionIndex(i)}
                        className={cn(
                          "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[13px]",
                          i === suggestionIndex
                            ? "bg-[var(--secondary-bg)] text-primary-text"
                            : "text-secondary-text"
                        )}
                      >
                        <span>{cat.label} contains</span>
                        <span className="font-medium">&ldquo;{searchTerm}&rdquo;</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Sort dropdown */}
            {sortOptions && sortOptions.length > 0 && onSortChange && (
              <Dropdown
                value={activeSortValue}
                onValueChange={onSortChange}
                options={sortOptions.map((option) => ({
                  value: option.value,
                  label: option.label,
                  selectedLabel: option.selectedLabel,
                }))}
                placeholder="Sort by"
                icon={ArrowUpDown}
                mobileIconOnly
                showChevron
                className={TOOLBAR_SORT_BUTTON_CLASS}
              />
            )}

            {/* Page-specific right actions (save, share, etc.) */}
            {rightActions}
          </div>
        </div>
      ) : null}
    </div>
  );
}
