import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { isFilterValue, setFilterValue } from "@/features/table/utils";
import { cn } from "@/lib/utils";
import * as Ttable from "@tanstack/react-table";
import React, { ComponentProps, createContext, use, useState } from "react";
import { Select } from "../select";

const Ctx = createContext<{
  open: boolean;
  onOpenChange: (value: boolean) => void;
}>({ open: false, onOpenChange: () => {} });

type FacetedSelectProps<TData> = {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  children: React.ReactNode;
};

function Faceted<TData>({
  open: openProp,
  onOpenChange: onOpenChangeProp,
  children,
}: FacetedSelectProps<TData>) {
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

type FacetedTriggerProps = {
  accessory?: React.ReactNode;
  title: string;
} & React.ComponentProps<typeof PopoverTrigger>;

Faceted.Trigger = function ({
  className,
  title,
  accessory,
  ...props
}: FacetedTriggerProps) {
  const { open } = use(Ctx);

  return (
    <PopoverTrigger
      className={cn(
        "!w-fit flex items-center justify-start text-xs h-8 overflow-hidden gap-2 rounded-md border border-subtle-border bg-secondary-bg px-3 py-2 ",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=open]:bg-subtle-bg",
        className,
      )}
      {...props}
    >
      {accessory}
      {title}
    </PopoverTrigger>
  );
};

type FacetedContentProps<TData> = {
  table: Ttable.Table<TData>;
  columnId: string;
  className?: string;
  onClose?: () => void;
  items: (
    | {
        label: string;
        value: string;
      }
    | {
        id: string;
        label: string;
        type: "clear";
      }
  )[];
} & ComponentProps<typeof PopoverContent>;

Faceted.Content = function FacetedContent<TData>({
  onClose: onCloseProp,
  className,
  table,
  columnId,
  items,
  ...rest
}: FacetedContentProps<TData>) {
  const { onOpenChange } = use(Ctx);
  const column = table.getColumn(columnId);
  const value = (() => {
    const fnValue = column?.getFilterValue();
    if (!isFilterValue(fnValue)) return undefined;

    return fnValue.value[0];
  })();

  const setFilter = (value: Ttable.Updater<any>) => {
    column?.setFilterValue(value);
  };

  const onClose = () => {
    onOpenChange(false);
    onCloseProp?.();
  };

  return (
    <PopoverContent
      className={cn(
        "border-[0.5px] border-subtle-border max-h-96 w-auto min-w-[8rem] overflow-y-auto rounded-md bg-secondary-bg text-primary-text shadow-md data-[side=bottom]:slide-in-from-top-2",
        "data-[state=open]:animate-in  data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        "p-1",
        className,
      )}
      {...rest}
    >
      {items.map((item) =>
        "type" in item ? (
          <Select.CustomItem
            key={item.type}
            className="text-xs"
            onClick={() => {
              setFilter(undefined);
              onClose();
            }}
            showCheckIcon={value == undefined}
          >
            {item.label}
          </Select.CustomItem>
        ) : (
          <Select.CustomItem
            key={item.value}
            className="text-xs"
            onClick={() => {
              setFilterValue(column, {
                type: "equals",
                value: [item.value],
              });
              onClose();
            }}
            showCheckIcon={value === item.value}
          >
            {item.label}
          </Select.CustomItem>
        ),
      )}
    </PopoverContent>
  );
};

export { Faceted };
