"use client";

import { Popover, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import React, { ComponentProps, createContext, use, useState } from "react";
import { Select } from "../select";
import { DropdownButton } from "@/components/dropdown-2";
import { PopoverTrigger } from "@radix-ui/react-popover";
import { setFilterValue, isFilterValue } from "@/features/table/utils";
import type * as Ttable from "@tanstack/react-table";

const Ctx = createContext<{
  open: boolean;
  onOpenChange: (value: boolean) => void;
}>({ open: false, onOpenChange: () => {} });

type MultiSelectFilterProps = ComponentProps<typeof Popover>;

export function MultiSelectFilter({
  open: openProp,
  onOpenChange: onOpenChangeProp,
  children,
}: MultiSelectFilterProps) {
  const [_open, setOpen] = useState(false);
  const open = openProp ?? _open;

  const onOpenChange = (value: boolean) => {
    onOpenChangeProp?.(value);
    setOpen(value);
  };

  return (
    <Ctx value={{ open, onOpenChange }}>
      <Popover open={open} onOpenChange={onOpenChange}>
        {children}
      </Popover>
    </Ctx>
  );
}

type MultiSelectFilterContentProps<TData> = {
  table: Ttable.Table<TData>;
  columnId: string;
  className?: string;
  onClose?: () => void;
  items: (
    | { label: string; value: string }
    | { id: string; label: string; type: "clear" }
  )[];
} & ComponentProps<typeof PopoverContent>;

MultiSelectFilter.Trigger = function MultiSelectFilterTrigger({
  ...rest
}: ComponentProps<typeof DropdownButton>) {
  return (
    <PopoverTrigger asChild>
      <DropdownButton className="w-[125px]" {...rest} />
    </PopoverTrigger>
  );
};

MultiSelectFilter.Content = function MultiSelectFilterContent<TData>({
  className,
  items,
  table,
  columnId,
  onClose: onCloseProp,
  ...rest
}: MultiSelectFilterContentProps<TData>) {
  const { onOpenChange } = use(Ctx);
  const column = table.getColumn(columnId);

  // Derive selected values directly from filter (reactive)
  const selectedValues = (() => {
    const filterValue = column?.getFilterValue();
    if (!isFilterValue(filterValue)) return [];
    if (filterValue.type !== "in-array") return [];
    return filterValue.value;
  })();

  const handleItemClick = (itemValue: string) => {
    const newValues = selectedValues.includes(itemValue)
      ? selectedValues.filter((v) => v !== itemValue) // Deselect
      : [...selectedValues, itemValue]; // Select

    // Update column filter
    if (newValues.length === 0) {
      column?.setFilterValue(undefined); // Clear filter
    } else {
      setFilterValue(column, {
        type: "in-array",
        value: newValues,
      });
    }
  };

  const handleClearClick = () => {
    column?.setFilterValue(undefined);
    onOpenChange(false);
    onCloseProp?.();
  };

  return (
    <PopoverContent
      className={cn(
        "border-[0.5px] border-subtle-border max-h-96 w-auto min-w-[8rem] overflow-hidden rounded-lg bg-secondary-bg text-primary-text shadow-md data-[side=bottom]:slide-in-from-top-2",
        "data-[state=open]:animate-in  data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        "p-1",
        className,
      )}
      {...rest}
    >
      {items.map((item) =>
        "type" in item ? (
          // Clear/Reset item
          <Select.CustomItem
            key={item.type}
            className="text-xs"
            onClick={handleClearClick}
            showCheckIcon={selectedValues.length === 0}
          >
            {item.label}
          </Select.CustomItem>
        ) : (
          // Regular selectable item
          <Select.CustomItem
            key={item.value}
            className="text-xs"
            onClick={() => handleItemClick(item.value)}
            showCheckIcon={selectedValues.includes(item.value)}
          >
            {item.label}
          </Select.CustomItem>
        ),
      )}
    </PopoverContent>
  );
};
