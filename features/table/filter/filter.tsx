import { DropdownButton } from "@/components/dropdown-2";
import { Button } from "@/components/ui/button";
import { customFilterFn, getMeta, isFilterValue } from "@/features/table/utils";
import * as Popover from "@radix-ui/react-popover";
import type * as Ttable from "@tanstack/react-table";
import { AnimatePresence, motion } from "framer-motion";
import { ListFilterIcon, XIcon } from "@/components/icons";
import { isValidElement, useState } from "react";

type FilterNodeProps<TData> = {
  table: Ttable.Table<TData>;
  columnId: string;
  onClose: () => void;
};

export function FilterPopup<TData, TValue>({
  header,
  setOpen,
  ...rest
}: {
  header: Ttable.Header<TData, TValue>;
  setOpen?: (open: string | undefined) => void;
} & Record<string, unknown>) {
  const table = header.getContext().table;
  const column = header.column;
  const filterFn = column?.getFilterFn();

  const onClose = () => setOpen?.(undefined);

  if (!filterFn || filterFn !== customFilterFn) {
    return null;
  }

  const filterNode = getMeta(column, "filterNode");

  if (typeof filterNode !== "function") return;
  const filterNodeProps: FilterNodeProps<TData> = {
    table,
    columnId: column.id,
    onClose,
    ...rest,
  };

  const node = filterNode(filterNodeProps);

  if (!isValidElement(node)) return;

  return <>{node}</>;
}

export function AppliedFilterRow<TData>({
  table,
}: {
  table: Ttable.Table<TData>;
}) {
  const { columnFilters } = table.getState();

  return (
    <div className="flex mr-auto items-center gap-2">
      <AnimatePresence mode="popLayout">
        {columnFilters.map((filter) => {
          const column = table.getColumn(filter.id);

          const filterValue = filter.value;
          if (!column) return null;
          if (!isFilterValue(filterValue)) return null;

          return (
            <motion.div
              key={column.id}
              className="flex items-center"
              layout="position"
              exit={{ opacity: 0, scale: 0.5 }}
            >
              <button className="table-chip rounded-l-full rounded-r-none border-r-0 pl-3 pr-1 h-7 text-xs text-primary-text">
                {String(getMeta(column, "label") ?? column.id)}
              </button>

              <button
                className="table-chip rounded-l-none rounded-r-full pl-1 pr-2 h-7 text-xs text-primary-text hover:text-red"
                onClick={() => column.setFilterValue(undefined)}
              >
                <XIcon className="size-3" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export type { FilterNodeProps };

type RenderFilterProps = {
  filter: unknown;
};

function RenderFilter({ filter }: RenderFilterProps) {
  const className = "text-tertiary-text";
  const valueClassName = "text-tertiary-text";

  if (filter === undefined) {
    return (
      <span className={className}>
        <span className={valueClassName}>-</span>
      </span>
    );
  }

  if (isFilterValue(filter)) {
    switch (filter.type) {
      case "equals":
        return (
          <span className={className}>
            is <span className={valueClassName}>&quot;{filter.value}&quot;</span>
          </span>
        );

      case "includes":
        return (
          <span className={className}>
            Includes <span className={valueClassName}>{filter.value}</span>
          </span>
        );

      case "number-range": {
        const [min, max] = filter.value;
        const hasMin = min !== "";
        const hasMax = max !== "";

        if (hasMin && hasMax) {
          return (
            <span className={className}>
              is between:
              <span className={valueClassName}>{min}</span>
              {" - "}
              <span className={valueClassName}>{max}</span>
            </span>
          );
        }
        if (hasMin) {
          return (
            <span className={className}>
              {"≥ "}
              <span className={valueClassName}>{min}</span>
            </span>
          );
        }
        if (hasMax) {
          return (
            <span className={className}>
              {"≤ "}
              <span className={valueClassName}>{max}</span>
            </span>
          );
        }
        return null;
      }
    }
  }

  return (
    <span className={className}>
      <span className={valueClassName}>{String(filter)}</span>
    </span>
  );
}

export function GlobalFiltersPopover({ table }: { table: Ttable.Table<unknown> }) {
  const columns = table.getAllLeafColumns();
  const [open, setOpen] = useState<string | undefined>(undefined);

  const getHeader = (columnId: string) =>
    table.getFlatHeaders().find((h) => h.column.id === columnId);

  return (
    <>
      <Popover.Root
        open={open != undefined}
        onOpenChange={(open) => !open && setOpen(undefined)}
      >
        <Popover.Trigger asChild>
          <DropdownButton
            className="w-auto"
            icon={ListFilterIcon}
            onClick={() => setOpen("menu")}
          >
            Filter
          </DropdownButton>
        </Popover.Trigger>

        {open === "menu" ? (
          <Popover.Content
            side="bottom"
            sideOffset={8}
            align="start"
            className="table-surface z-50 flex h-64 w-96 flex-col overflow-auto rounded-xl border border-[var(--table-row-border)] p-3"
          >
            <p className="text-sm font-medium text-primary-text">Filters</p>

            <div className="flex-1 space-y-2 pt-2">
              {columns
                .filter((x) => !!getMeta(x, "filterNode"))
                .toSorted((a, b) =>
                  a.getFilterValue() != null
                    ? -1
                    : b.getFilterValue() != null
                      ? 1
                      : 0,
                )
                .map((col) => {
                  const label =
                    (getMeta(col, "label") as string | undefined) ?? col.id;

                  return (
                    <div key={col.columnDef.id}>
                      <Button
                        className="w-full justify-start font-normal"
                        size="xs"
                        variant="secondary"
                        onClick={() => {
                          setOpen(col.id);
                        }}
                      >
                        {col.getFilterValue() === undefined ? (
                          <>
                            <span className="text-tertiary-text">
                              No Filters on{" "}
                            </span>
                            {label}
                          </>
                        ) : (
                          <>
                            <span className="text-tertiary-text">Where</span>
                            {label}{" "}
                            <RenderFilter filter={col.getFilterValue()} />
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })}
            </div>
          </Popover.Content>
        ) : open && getHeader(open) ? (
          <FilterPopup
            header={getHeader(open)!}
            setOpen={setOpen}
            align="start"
          />
        ) : null}
      </Popover.Root>
    </>
  );
}
