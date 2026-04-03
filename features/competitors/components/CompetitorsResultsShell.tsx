"use client";

import { ReactNode } from "react";
import type * as Ttable from "@tanstack/react-table";
import { SlidersHorizontalIcon } from "@/components/icons";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import { GlobalVisiblePopover } from "@/features/table/visible";
import { PageHeader } from "@/components/ui/page-header";
import { AccountTableToolbar } from "@/components/account-table";
import type { SortOption } from "@/components/account-table/types";
import { cn } from "@/lib/utils";

interface CompetitorsResultsShellProps<TData = unknown> {
    title: ReactNode;
    description: string;
    /** When false, collapse subtitle spacing entirely if description is empty */
    reserveDescriptionSpace?: boolean;
    /** Optional action rendered next to the title (e.g. edit button, add competitor) */
    titleAction?: ReactNode;
    table: Ttable.Table<TData> | null;
    projectCount: number;
    accountCount: number | null;
    /** When true, show loading placeholder instead of stale account counts */
    accountCountLoading?: boolean;
    /** Optional total count to show alongside filtered count (e.g. 1,000/100,000 accounts) */
    accountTotalCount?: number | null;
    /** When true and accountTotalCount is set, show filtered/total formatting */
    showAccountFraction?: boolean;
    /** Fully custom summary row content, used when default account/project wording does not fit */
    tableSummary?: ReactNode;
    /** Number of active filters — shown in the count row when > 0 */
    activeFilterCount?: number;
    /** Optional leading controls in the toolbar (e.g. segment tabs) */
    leftActions?: ReactNode;
    /** Filter dropdowns row (directory-style pill dropdowns) */
    filterRow?: ReactNode;
    /** Icon-only action buttons shown in the count row (e.g. save to list) */
    rightActions?: ReactNode;
    /** Controlled search value — forwarded to AccountTableToolbar */
    searchTerm?: string;
    /** Callback when search changes — forwarded to AccountTableToolbar */
    onSearchChange?: (value: string) => void;
    /** Sort preset options — forwarded to AccountTableToolbar */
    sortOptions?: SortOption[];
    /** Current sort value — forwarded to AccountTableToolbar */
    currentSort?: string;
    /** Callback when sort changes — forwarded to AccountTableToolbar */
    onSortChange?: (value: string) => void;
    /** Custom spacing wrapper for the results content below the toolbar */
    tableSectionClassName?: string;
    /** When true, consume the remaining route height and let the table region fill it. */
    fill?: boolean;
    children: ReactNode;
}

export default function CompetitorsResultsShell<TData = unknown>({
    title,
    description,
    reserveDescriptionSpace = true,
    titleAction,
    table,
    projectCount,
    accountCount,
    accountCountLoading = false,
    accountTotalCount,
    showAccountFraction = false,
    tableSummary: customTableSummary,
    activeFilterCount,
    leftActions,
    filterRow,
    rightActions,
    searchTerm,
    onSearchChange,
    sortOptions,
    currentSort,
    onSortChange,
    tableSectionClassName,
    fill = false,
    children,
}: CompetitorsResultsShellProps<TData>) {
    const displayAccounts = accountCount ?? 0;
    const displayTotalAccounts = accountTotalCount ?? 0;
    const shouldShowFraction =
        showAccountFraction && accountTotalCount != null && accountCount != null;

    // Build default summary content
    const defaultSummary = accountCountLoading ? (
        <div className="inline-flex min-h-8 items-center gap-2 text-[13px] font-normal text-secondary-text">
            <span className="animate-spin rounded-full h-3.5 w-3.5 border border-tertiary-text border-t-transparent" />
            <span>Loading accounts...</span>
        </div>
    ) : (
        <div
            className="inline-flex min-h-8 items-center gap-3 text-[13px] font-normal"
            style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
        >
            <TableSummaryMetric
                value={
                    shouldShowFraction
                        ? `${displayAccounts.toLocaleString()}/${displayTotalAccounts.toLocaleString()}`
                        : displayAccounts.toLocaleString()
                }
                label="accounts"
            />
            <span className="text-tertiary-text">&bull;</span>
            <TableSummaryMetric
                value={projectCount.toLocaleString()}
                label="projects"
            />
            {activeFilterCount != null && activeFilterCount >= 0 && (
                <>
                    <span className="text-tertiary-text">&bull;</span>
                    <TableSummaryMetric
                        value={activeFilterCount.toLocaleString()}
                        label={activeFilterCount === 1 ? "filter applied" : "filters applied"}
                    />
                </>
            )}
        </div>
    );

    // Build filter pills row (left actions + filter row combined)
    const filterPillsRow = (leftActions || filterRow) ? (
        <>
            {leftActions && <div>{leftActions}</div>}
            {filterRow && (
                <div className="p-0">
                    <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-body font-medium leading-4">
                        {filterRow}
                    </div>
                </div>
            )}
        </>
    ) : undefined;

    // Build column visibility button + page-specific right actions
    const combinedRightActions = (
        <div className="flex items-center gap-2">
            {rightActions}
            {table ? (
                <GlobalVisiblePopover
                    table={table}
                    trigger={() => (
                        <button
                            type="button"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
                            aria-label="All columns"
                        >
                            <SlidersHorizontalIcon className="h-4 w-4" />
                        </button>
                    )}
                />
            ) : (
                <button
                    type="button"
                    disabled
                    className="inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] opacity-45"
                    aria-label="All columns"
                >
                    <SlidersHorizontalIcon className="h-4 w-4 text-secondary-text" />
                </button>
            )}
        </div>
    );

    return (
        <div className={cn("pt-0 page-stack !space-y-10", fill && "table-region-fill flex min-h-0 flex-1 flex-col")}>
            {/* Row 1: Page header */}
            <section className={cn("section-heading", fill && "shrink-0")}>
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                        <PageHeader
                            title={title}
                            description={description}
                            reserveDescriptionSpace={reserveDescriptionSpace}
                            className="mb-0"
                        />
                    </div>
                    {titleAction ? <div className="shrink-0">{titleAction}</div> : null}
                </div>
            </section>

            <AccountTableToolbar
                filterPillsRow={filterPillsRow}
                tableSummary={customTableSummary ?? defaultSummary}
                searchTerm={searchTerm}
                onSearchChange={onSearchChange}
                sortOptions={sortOptions}
                currentSort={currentSort}
                onSortChange={onSortChange}
                rightActions={combinedRightActions}
                className={cn(filterPillsRow ? "gap-3" : undefined, fill && "shrink-0")}
            />

            <div
                className={cn(
                    "mt-4",
                    fill && "min-h-0 flex-1 overflow-hidden",
                    tableSectionClassName
                )}
            >
                {children}
            </div>
        </div>
    );
}
