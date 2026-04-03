import { Skeleton } from "@/components/ui/skeleton";
import { useLatestRef } from "@/hooks/use-latest-ref";
import { cn } from "@/lib/utils";
import { flexRender, Table, Row as TTableRow } from "@tanstack/react-table";
import { AnimatePresence, motion } from "framer-motion";
import React, { Fragment, useEffect, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ActionBar } from "./action-bar";
import { Cell, PopupCell } from "./cell";
import { HeaderCell } from "./header";
import { GlobalVisiblePopover } from "./visible";

function Row({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.li>) {
  return (
    <motion.li
      className={cn(
        "col-span-full grid grid-cols-subgrid border-b border-[var(--table-row-border)] transition-colors hover:bg-[var(--table-row-hover)]",
        className
      )}
      {...props}
    >
      {children}
    </motion.li>
  );
}

// Memoized row for virtualized rendering — plain <li> (no framer-motion overhead)
const VirtualTableRow = React.memo(function VirtualTableRow({
  row,
  rowClassName,
  bodyCellClassName,
  isResizingColumn,
  onRowClick,
  onRowMouseClick,
  onRowContextMenu,
  expandedRows,
  renderExpandedRow,
  _visibleColumnsKey,
}: {
  row: TTableRow<any>;
  rowClassName?: string | ((data: any, row: TTableRow<any>) => string);
  bodyCellClassName?: string;
  isResizingColumn: string | false;
  onRowClick?: (data: any, row: TTableRow<any>) => void;
  onRowMouseClick?: (data: any, row: TTableRow<any>, event: React.MouseEvent) => void;
  onRowContextMenu?: (data: any, row: TTableRow<any>, event: React.MouseEvent) => void;
  expandedRows?: string[];
  renderExpandedRow?: (props: { data: any; row: TTableRow<any> }) => React.ReactNode;
  _visibleColumnsKey: string;
}) {
  const computedRowClassName = typeof rowClassName === 'function'
    ? rowClassName(row.original, row)
    : rowClassName;

  return (
    <Fragment>
      <li
        className={cn(
          "col-span-full grid grid-cols-subgrid border-b border-[var(--table-row-border)] transition-colors hover:bg-[var(--table-row-hover)]",
          (onRowClick || onRowMouseClick) && "cursor-pointer select-none",
          "group/row",
          computedRowClassName
        )}
        onClick={(e) => {
          onRowClick?.(row.original, row);
          onRowMouseClick?.(row.original, row, e);
        }}
        onContextMenu={onRowContextMenu ? (e) => onRowContextMenu(row.original, row, e) : undefined}
      >
        {row.getVisibleCells().map((cell) => (
          <Cell
            key={cell.id}
            layout={isResizingColumn ? undefined : "position"}
            className={bodyCellClassName}
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </Cell>
        ))}
      </li>
      {expandedRows?.includes(row.id) &&
        renderExpandedRow?.({ data: row.original, row })}
    </Fragment>
  );
}, (prev, next) => (
  prev.row.original === next.row.original &&
  prev.isResizingColumn === next.isResizingColumn &&
  prev._visibleColumnsKey === next._visibleColumnsKey &&
  prev.rowClassName === next.rowClassName
));

const DEFAULT_COLUMN_WIDTH = "120px";

function Container<TData>({
  error,
  isLoading = false,
  hasMore = false,
  style,
  className,
  headerCellClassName,
  headerBackgroundClassName = "",
  rowClassName,
  bodyCellClassName,
  renderExpandedRow,
  children,
  table,
  expandedRows,
  spacer = true,
  debug = false,
  defaultColumnTemplate,
  defaultColumnWidths,
  loadingRowCount = 8,
  loadingMoreRowCount = 3,
  loadMoreRef,
  measureInitialColumnWidths = true,
  onRowClick,
  virtualize = false,
  virtualRowHeight = 44,
  virtualOverscan = 10,
  onRowMouseClick,
  onRowContextMenu,
  ...props
}: {
  error?: string;
  isLoading?: boolean;
  hasMore?: boolean;
  table: Table<TData>;
  expandedRows?: string[];
  headerCellClassName?: string;
  headerBackgroundClassName?: string;
  rowClassName?: string | ((data: TData, row: TTableRow<TData>) => string);
  bodyCellClassName?: string;
  /** Static template string for initial columns (position-based). Used when defaultColumnWidths is not provided. */
  defaultColumnTemplate?: string;
  /** Column ID → width map. When provided, widths are applied per visible column dynamically (column-based). Preferred for tables with variable visible columns. */
  defaultColumnWidths?: Record<string, string>;
  loadingRowCount?: number;
  loadingMoreRowCount?: number;
  loadMoreRef?: React.RefObject<HTMLLIElement | null>;
  /** When false, keeps column sizing fluid from template/default widths (e.g. fr tracks). */
  measureInitialColumnWidths?: boolean;
  renderExpandedRow?: (props: {
    data: TData;
    row: TTableRow<TData>;
  }) => React.ReactNode;
  debug?: boolean;
  spacer?: boolean;
  onRowClick?: (data: TData, row: TTableRow<TData>) => void;
  /** Enable row virtualization — only renders visible rows for large datasets. */
  virtualize?: boolean;
  /** Estimated row height in pixels for the virtualizer (default: 44). */
  virtualRowHeight?: number;
  /** Number of extra rows to render above/below the visible area (default: 10). */
  virtualOverscan?: number;
  /** Row click handler that also receives the native mouse event (for shift/cmd detection) */
  onRowMouseClick?: (data: TData, row: TTableRow<TData>, event: React.MouseEvent) => void;
  /** Right-click handler for rows */
  onRowContextMenu?: (data: TData, row: TTableRow<TData>, event: React.MouseEvent) => void;
} & React.ComponentProps<"ul">) {
  const listRef = useRef<HTMLUListElement>(null);

  const { columnSizing, columnSizingInfo } = table.getState();
  const latestColumnSizing = useLatestRef(columnSizing);

  const rows = table.getRowModel().rows;
  const rowCount = rows.length;
  const finalColumnOrder = table
    .getVisibleLeafColumns()
    .map((column) => column.id);
  const loadingColumnOrder =
    finalColumnOrder.length > 0 ? finalColumnOrder : ["__loading__"];

  const visibleColumnsKey = finalColumnOrder.join(",");

  // Virtualizer — always called (rules of hooks), uses count=0 when disabled
  const virtualizer = useVirtualizer({
    count: virtualize ? rowCount : 0,
    getScrollElement: () => listRef.current,
    estimateSize: () => virtualRowHeight,
    overscan: virtualOverscan,
  });

  const virtualItems = virtualizer.getVirtualItems();
  const virtualTotalSize = virtualizer.getTotalSize();
  const virtualPaddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const virtualPaddingBottom =
    virtualItems.length > 0
      ? virtualTotalSize - virtualItems[virtualItems.length - 1].end
      : 0;

  const columnTemplate = useMemo(() => {
    const isEmpty = Object.keys(columnSizing).length === 0;

    // When columnSizing is empty, use defaultColumnWidths (column-based) if provided
    if (isEmpty && defaultColumnWidths) {
      return finalColumnOrder
        .map((columnId) => defaultColumnWidths[columnId] ?? DEFAULT_COLUMN_WIDTH)
        .join(" ");
    }

    if (isEmpty && defaultColumnTemplate) {
      return defaultColumnTemplate;
    }

    return finalColumnOrder
      .map((columnId) =>
        columnId in columnSizing
          ? columnSizing[columnId] + "px"
          : defaultColumnWidths?.[columnId] ?? DEFAULT_COLUMN_WIDTH
      )
      .join(" ");
  }, [columnSizing, finalColumnOrder, defaultColumnTemplate, defaultColumnWidths]);

  useEffect(() => {
    if (!measureInitialColumnWidths) return;

    const ul = listRef.current;
    const li = [...(ul?.children ?? [])].find((x) => x.tagName === "LI");

    if (ul == null) return;
    if (li == null) return;
    if (rowCount === 0) return;

    const widths: Record<string, number> = { ...latestColumnSizing.current };

    for (const el of li.children) {
      const columnId = el.getAttribute("data-key")!;
      if (
        !columnId ||
        columnId in widths ||
        (defaultColumnWidths != null && columnId in defaultColumnWidths)
      ) {
        continue;
      }
      const width = el.getBoundingClientRect().width;

      widths[columnId] = width;
    }

    table.setColumnSizing(widths);
  }, [measureInitialColumnWidths, rowCount, latestColumnSizing, table, defaultColumnWidths]);

  return (
    <>
      {debug && (
        <details>
          <summary>Column Sizing</summary>
          <pre>{JSON.stringify(columnSizing, null, 2)}</pre>
        </details>
      )}

      {spacer && <div role="spacer" className="h-4" />}

      <ul
        ref={listRef}
        style={{
          gridTemplateColumns: columnTemplate,
          ...style,
        }}
        className={cn(
          "table-surface table-grid-scroll relative grid h-full content-start overflow-y-auto overflow-x-hidden rounded-[20px] pb-2",
          className
        )}
        {...props}
      >
        {/* Header */}
        {table.getHeaderGroups().map((hGroup) => (
          <li
            key={hGroup.id}
            className={cn(
              "sticky top-0 z-10 col-span-full grid grid-cols-subgrid border-b border-[var(--table-row-border)] [background:linear-gradient(var(--table-header-bg),var(--table-header-bg)),var(--primary-bg)]",
              headerBackgroundClassName
            )}
          >
            {hGroup.headers.map((header) => (
              <HeaderCell<TData>
                className={headerCellClassName}
                header={header}
                data-key={header.column.id}
                key={header.id}
                layout={
                  columnSizingInfo.isResizingColumn ? undefined : "position"
                }
              />
            ))}
          </li>
        ))}

        {/* Body */}
        {error ? (
          <li className="col-span-full pt-24 flex items-center justify-center text-sm text-[var(--red)]">
            {error}
          </li>
        ) : isLoading ? (
          Array.from({ length: loadingRowCount }).map((_, rowIndex) => (
            <Row
              key={`loading-row-${rowIndex}`}
              layout="position"
              className="pointer-events-none"
            >
              {loadingColumnOrder.map((columnId, columnIndex) => (
                <Cell
                  key={`loading-cell-${rowIndex}-${columnId}`}
                  className={bodyCellClassName}
                >
                  <Skeleton
                    className={cn(
                      "h-4",
                      columnIndex === 0 ? "w-24" : "w-full max-w-[140px]"
                    )}
                  />
                </Cell>
              ))}
            </Row>
          ))
        ) : virtualize ? (
          /* Virtualized rendering — only visible rows + spacers for scroll height */
          <>
            {virtualPaddingTop > 0 && (
              <li
                style={{
                  height: virtualPaddingTop,
                  backgroundImage: [
                    `repeating-linear-gradient(to bottom, transparent 0px, transparent ${Math.floor(virtualRowHeight / 2 - 8)}px, var(--secondary-text) ${Math.floor(virtualRowHeight / 2 - 8)}px, var(--secondary-text) ${Math.floor(virtualRowHeight / 2 + 8)}px, transparent ${Math.floor(virtualRowHeight / 2 + 8)}px, transparent ${virtualRowHeight}px)`,
                    `repeating-linear-gradient(to bottom, transparent 0px, transparent ${virtualRowHeight - 1}px, var(--table-row-border) ${virtualRowHeight - 1}px, var(--table-row-border) ${virtualRowHeight}px)`,
                  ].join(", "),
                }}
                className="col-span-full animate-pulse"
                aria-hidden
              />
            )}
            {virtualItems.map((virtualItem) => {
              const row = rows[virtualItem.index];
              return (
                <VirtualTableRow
                  key={row.id}
                  row={row}
                  rowClassName={rowClassName as any}
                  bodyCellClassName={bodyCellClassName}
                  isResizingColumn={columnSizingInfo.isResizingColumn}
                  onRowClick={onRowClick as any}
                  onRowMouseClick={onRowMouseClick as any}
                  onRowContextMenu={onRowContextMenu as any}
                  expandedRows={expandedRows}
                  renderExpandedRow={renderExpandedRow as any}
                  _visibleColumnsKey={visibleColumnsKey}
                />
              );
            })}
            {virtualPaddingBottom > 0 && (
              <li
                style={{
                  height: virtualPaddingBottom,
                  backgroundImage: [
                    `repeating-linear-gradient(to bottom, transparent 0px, transparent ${Math.floor(virtualRowHeight / 2 - 8)}px, var(--secondary-text) ${Math.floor(virtualRowHeight / 2 - 8)}px, var(--secondary-text) ${Math.floor(virtualRowHeight / 2 + 8)}px, transparent ${Math.floor(virtualRowHeight / 2 + 8)}px, transparent ${virtualRowHeight}px)`,
                    `repeating-linear-gradient(to bottom, transparent 0px, transparent ${virtualRowHeight - 1}px, var(--table-row-border) ${virtualRowHeight - 1}px, var(--table-row-border) ${virtualRowHeight}px)`,
                  ].join(", "),
                }}
                className="col-span-full animate-pulse"
                aria-hidden
              />
            )}
          </>
        ) : (
          /* Non-virtualized rendering (original behavior) */
          rows.map((row) => {
            // Support both string and function for rowClassName
            const computedRowClassName = typeof rowClassName === 'function'
              ? rowClassName(row.original, row)
              : rowClassName;
            return (
              <Fragment key={row.id}>
                <Row
                  layout="position"
                  className={cn(
                    (onRowClick || onRowMouseClick) &&
                    "cursor-pointer select-none transition-colors hover:bg-[var(--table-row-hover)]",
                    "group/row",
                    computedRowClassName
                  )}
                  onClick={(e) => {
                    onRowClick?.(row.original, row);
                    onRowMouseClick?.(row.original, row, e);
                  }}
                  onContextMenu={(e) => {
                    onRowContextMenu?.(row.original, row, e);
                  }}
                >
                  <AnimatePresence mode="popLayout">
                    {row.getVisibleCells().map((cell) => (
                      <Cell
                        key={cell.id}
                        layout={
                          columnSizingInfo.isResizingColumn
                            ? undefined
                            : "position"
                        }
                        className={bodyCellClassName}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </Cell>
                    ))}
                  </AnimatePresence>
                </Row>

                {expandedRows?.includes(row.id) &&
                  renderExpandedRow?.({
                    data: row.original,
                    row,
                  })}
              </Fragment>
            );
          })
        )}

        {!error &&
          !isLoading &&
          hasMore &&
          Array.from({ length: loadingMoreRowCount }).map((_, rowIndex) => (
            <li
              key={`loading-more-row-${rowIndex}`}
              ref={rowIndex === 0 ? loadMoreRef : undefined}
              className="col-span-full grid grid-cols-subgrid border-b border-[var(--table-row-border)] pointer-events-none"
            >
              {loadingColumnOrder.map((columnId, columnIndex) => (
                <div
                  key={`loading-more-cell-${rowIndex}-${columnId}`}
                  className={cn("px-4 py-3", bodyCellClassName)}
                >
                  <Skeleton
                    className={cn(
                      "h-4",
                      columnIndex === 0 ? "w-24" : "w-full max-w-[140px]"
                    )}
                  />
                </div>
              ))}
            </li>
          ))}

        {children}
      </ul>
    </>
  );
}

export { ActionBar, Cell, Container, HeaderCell, PopupCell, Row, GlobalVisiblePopover as ViewButton };
