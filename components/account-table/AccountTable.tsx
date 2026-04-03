"use client";

import { useEffect, useRef } from "react";
import type * as Ttable from "@tanstack/react-table";
import { useObserver } from "@/hooks/use-observer";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";

export interface AccountTableProps<TData> {
  data: TData[];
  columns: Ttable.ColumnDef<TData, unknown>[];
  isLoading: boolean;
  error?: string;
  hasNextPage?: boolean;
  fetchNextPage?: () => void;
  sorting?: Ttable.SortingState;
  onSortingChange?: Ttable.OnChangeFn<Ttable.SortingState>;
  columnFilters?: Ttable.ColumnFiltersState;
  onColumnFiltersChange?: Ttable.OnChangeFn<Ttable.ColumnFiltersState>;
  columnVisibility?: Ttable.VisibilityState;
  onColumnVisibilityChange?: Ttable.OnChangeFn<Ttable.VisibilityState>;
  manualSorting?: boolean;
  manualFiltering?: boolean;
  defaultColumnTemplate?: string;
  defaultColumnWidths?: Record<string, string>;
  measureInitialColumnWidths?: boolean;
  className?: string;
  emptyMessage?: string;
  showLimitBanner?: boolean;
  onTableInstance?: (table: Ttable.Table<TData> | null) => void;
  onRowClick?: (data: TData, row: Ttable.Row<TData>) => void;
  onRowMouseClick?: (
    data: TData,
    row: Ttable.Row<TData>,
    event: React.MouseEvent
  ) => void;
  onRowContextMenu?: (
    data: TData,
    row: Ttable.Row<TData>,
    event: React.MouseEvent
  ) => void;
  rowClassName?: string | ((data: TData, row: Ttable.Row<TData>) => string);
  virtualize?: boolean;
  virtualRowHeight?: number;
  virtualOverscan?: number;
}

export default function AccountTable<TData>({
  data,
  columns,
  isLoading,
  error,
  hasNextPage = false,
  fetchNextPage,
  sorting,
  onSortingChange,
  columnFilters,
  onColumnFiltersChange,
  columnVisibility,
  onColumnVisibilityChange,
  manualSorting = true,
  manualFiltering = true,
  defaultColumnTemplate,
  defaultColumnWidths,
  measureInitialColumnWidths = true,
  className,
  emptyMessage = "No accounts found",
  showLimitBanner = false,
  onTableInstance,
  onRowClick,
  onRowMouseClick,
  onRowContextMenu,
  rowClassName,
  virtualize = false,
  virtualRowHeight = 44,
  virtualOverscan = 10,
}: AccountTableProps<TData>) {
  const loadMoreRef = useRef<HTMLLIElement>(null);

  const table = useReactTable({
    columns,
    data,
    manualSorting,
    manualFiltering,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
    onSortingChange,
    onColumnFiltersChange,
    onColumnVisibilityChange,
  });

  useObserver(
    loadMoreRef,
    () => {
      if (!isLoading && hasNextPage) {
        fetchNextPage?.();
      }
    },
    [fetchNextPage, hasNextPage, isLoading]
  );

  useEffect(() => {
    onTableInstance?.(table);
    return () => onTableInstance?.(null);
  }, [onTableInstance, table]);

  const isEmpty = !isLoading && data.length === 0;

  return (
    <Table.Container
      table={table}
      defaultColumnTemplate={defaultColumnTemplate}
      defaultColumnWidths={defaultColumnWidths}
      measureInitialColumnWidths={measureInitialColumnWidths}
      isLoading={isLoading}
      error={error}
      className={className}
      spacer={false}
      hasMore={hasNextPage}
      loadMoreRef={loadMoreRef}
      onRowClick={onRowClick}
      onRowMouseClick={onRowMouseClick}
      onRowContextMenu={onRowContextMenu}
      rowClassName={rowClassName}
      virtualize={virtualize}
      virtualRowHeight={virtualRowHeight}
      virtualOverscan={virtualOverscan}
    >
      {isEmpty ? (
        <li className="col-span-full pt-24 flex items-center justify-center text-xs text-tertiary-text">
          {emptyMessage}
        </li>
      ) : null}
      {showLimitBanner && !isEmpty ? (
        <li className="col-span-full py-4 flex items-center justify-center text-xs text-tertiary-text border-t border-[var(--table-row-border)]">
          We limit the data to 150 to stop missuse of platform
        </li>
      ) : null}
    </Table.Container>
  );
}
