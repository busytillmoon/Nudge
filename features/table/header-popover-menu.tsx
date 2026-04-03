import * as CnPopover from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type * as Ttable from "@tanstack/react-table";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EyeOffIcon,
  ListFilterIcon,
} from "@/components/icons";
import React from "react";

type HeaderPopoverMenuProps<TData> = {
  header: Ttable.Header<TData, unknown>;
  setOpen?: (value: string | undefined) => void;
};

function MenuItem({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "flex h-8 items-center gap-2 rounded-md px-3 text-left text-xs font-medium text-secondary-text transition-colors",
        "hover:bg-subtle-bg/80 hover:text-primary-text",
        "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-tertiary-text",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function HeaderPopoverMenu<TData>({
  header,
  setOpen,
}: HeaderPopoverMenuProps<TData>) {
  const onClose = () => setOpen?.(undefined);

  const handleClick = () => {
    if (header.column.getIsSorted() === "asc") {
      header.column.clearSorting();
    } else {
      header.column.toggleSorting(false);
    }

    onClose?.();
  };

  const handleFilterClick = () => {
    setOpen?.("filter")
  };

  return (
    <>
      <CnPopover.PopoverContent className="table-surface z-50 flex w-[132px] flex-col gap-1 rounded-xl border border-[var(--table-row-border)] p-1.5">
        <MenuItem
          onClick={handleClick}
          disabled={!header.column.getCanSort()}
        >
          <ArrowUpIcon className="size-[1em]" />
          Asc
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (header.column.getIsSorted() === "desc") {
              header.column.clearSorting();
            } else {
              header.column.toggleSorting(true);
            }

            onClose?.();
          }}
          disabled={!header.column.getCanSort()}
        >
          <ArrowDownIcon className="size-[1em]" />
          Desc
        </MenuItem>

        <MenuItem
          disabled={!header.column.getCanFilter()}
          onClick={handleFilterClick}
        >
          <ListFilterIcon className="size-[1em]" />
          Filter
        </MenuItem>

        <MenuItem
          disabled={!header.column.getCanHide()}
          onClick={() => {
            header.column.toggleVisibility(false);

            onClose?.();
          }}
        >
          <EyeOffIcon className="size-[1em]" />
          Hide
        </MenuItem>
      </CnPopover.PopoverContent>
    </>
  );
}

export default HeaderPopoverMenu;
