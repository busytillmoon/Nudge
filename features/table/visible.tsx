"use client";

import { useState, useEffect } from "react";
import {
  EyeIcon,
  EyeOffIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "@/components/icons";
import type * as Ttable from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import {
  getColumnLabel,
  getIsDisplayColumn,
  getVisibilityCategory,
} from "./utils";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

type VisibleButtonProps = React.ComponentProps<"button">;

function VisibleButton({ className, ...props }: VisibleButtonProps) {
  return (
    <button
      className={cn(
        "p-1 box-content text-sm bg-secondary-bg rounded-sm",
        className
      )}
      {...props}
    >
      <EyeIcon className="size-[1em]" />
    </button>
  );
}

const VISIBILITY_CATEGORY_ORDER = [
  "Overview",
  "𝕏 (Twitter) KPIs",
  "Company & Role",
  "Professional",
  "Projects & Networks",
  "Tags & Narrative",
  "Luma",
  "Trader Metrics",
  "Telegram KPIs",
  "On-chain / Cashtag KPIs",
] as const;

function GlobalVisiblePopover<TData>({
  table,
  trigger,
}: {
  table: Ttable.Table<TData>;
  /** Optional custom trigger. Receives visible column count for badge. */
  trigger?: (visibleCount: number) => React.ReactNode;
}) {
  const allColumns = table
    .getAllColumns()
    .filter((column) => !getIsDisplayColumn(column));

  const columnsByCategory = allColumns.reduce<
    Record<string, Ttable.Column<TData, unknown>[]>
  >((acc, column) => {
    const category = getVisibilityCategory(column);
    if (!acc[category]) acc[category] = [];
    acc[category].push(column);
    return acc;
  }, {});

  const categoryOrder = [
    ...VISIBILITY_CATEGORY_ORDER.filter((c) => c in columnsByCategory),
    ...Object.keys(columnsByCategory).filter(
      (c) => !VISIBILITY_CATEGORY_ORDER.includes(c as (typeof VISIBILITY_CATEGORY_ORDER)[number])
    ),
  ];

  const [open, setOpen] = useState(false);
  const [localVisibility, setLocalVisibility] = useState<
    Record<string, boolean>
  >(() => ({ ...(table.getState().columnVisibility ?? {}) }));

  useEffect(() => {
    if (open) {
      setLocalVisibility({ ...(table.getState().columnVisibility ?? {}) });
    }
  }, [open, table]);

  const isColumnVisible = (columnId: string) =>
    !(columnId in localVisibility) || localVisibility[columnId] !== false;

  const allVisibleInCategory = (category: string) =>
    (columnsByCategory[category] ?? []).every((col) =>
      isColumnVisible(col.id)
    );

  const toggleColumn = (columnId: string) => {
    const nextVisible = !isColumnVisible(columnId);
    setLocalVisibility((prev) => ({ ...prev, [columnId]: nextVisible }));
  };

  const toggleCategory = (category: string, visible: boolean) => {
    const columns = columnsByCategory[category] ?? [];
    setLocalVisibility((prev) => {
      const next = { ...prev };
      columns.forEach((col) => {
        next[col.id] = visible;
      });
      return next;
    });
  };

  const applyAndClose = () => {
    table.setColumnVisibility(() => ({ ...localVisibility }));
    setOpen(false);
  };

  const visibleCount = table.getVisibleLeafColumns().filter(
    (col) => !getIsDisplayColumn(col)
  ).length;

  const defaultTrigger = (
    <button
      className={cn(
        "table-chip flex h-8 items-center gap-2 px-3 text-xs text-primary-text"
      )}
    >
      <SlidersHorizontalIcon className="size-3.5" />
      View
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ? trigger(visibleCount) : defaultTrigger}
      </DialogTrigger>
      <DialogContent
        className={cn(
          "w-[600px] max-w-[calc(100vw-2rem)] p-0 rounded-xl border border-neutral-border",
          "bg-primary-card/95 backdrop-blur-lg shadow-[var(--surface-shadow-md)] overflow-hidden",
          "flex flex-col max-h-[calc(100vh-8rem)] [&>button]:hidden"
        )}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-subtle-bg">
          <h3 className="text-sm font-medium text-primary-text">
            Adjust columns
          </h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded-md text-tertiary-text hover:text-primary-text hover:bg-subtle-bg transition-colors"
            aria-label="Close"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 max-h-[360px] overflow-y-auto">
          <div className="p-4 space-y-5">
            {categoryOrder.map((category) => {
              const columns = columnsByCategory[category] ?? [];
              if (columns.length === 0) return null;

              const showAll = allVisibleInCategory(category);

              return (
                <div key={category} className="space-y-3">
                  {/* Section header */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-primary-text">
                      {category}
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-secondary-text hover:text-primary-text transition-colors">
                      <span>Show all</span>
                      <Checkbox
                        checked={showAll}
                        onCheckedChange={(checked) =>
                          toggleCategory(category, !!checked)
                        }
                        className="h-4 w-4 rounded border-neutral-border bg-tertiary-bg data-[state=checked]:bg-red data-[state=checked]:border-red"
                      />
                    </label>
                  </div>

                  {/* Column items grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-primary-bg p-2 rounded-lg">
                    {columns.map((column) => {
                      const visible = isColumnVisible(column.id);
                      const label =
                        getColumnLabel(table, column.id) ?? column.id;

                      return (
                        <button
                          key={column.id}
                          type="button"
                          onClick={() => toggleColumn(column.id)}
                          className={cn(
                            "flex items-center justify-between gap-2 px-3 py-2 rounded-lg",
                            "text-sm text-primary-text transition-colors",
                            "border border-transparent hover:border-subtle-border",
                            visible
                              ? "bg-tertiary-bg hover:bg-tertiary-bg"
                              : "bg-primary-bg hover:bg-primary-bg"
                          )}
                        >
                          <span className="truncate text-left">{label}</span>
                          {visible ? (
                            <EyeIcon className="size-4 shrink-0 text-secondary-text" />
                          ) : (
                            <EyeOffIcon className="size-4 shrink-0 text-tertiary-text" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer with Done button */}
        <div className="flex justify-end p-4 pt-3 border-t border-subtle-bg">
          <Button
            
            onClick={applyAndClose}
            className="bg-red hover:bg-red/90 text-white rounded-lg px-4"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { VisibleButton, GlobalVisiblePopover };
