import * as CnPopover from "@/components/ui/popover";
import { getIsDisplayColumn } from "@/features/table/utils";
import { cn } from "@/lib/utils";
import type * as Ttable from "@tanstack/react-table";
import { flexRender } from "@tanstack/react-table";
import React, { useEffect, useRef, useState } from "react";
import { Cell } from "./cell";
import { FilterPopup } from "./filter/filter";
import HeaderPopoverMenu from "./header-popover-menu";

type HeaderCellProps<TData> = {
  header: Ttable.Header<TData, unknown>;
} & Omit<React.ComponentProps<typeof Cell>, "children">;

function HeaderCell<TData>({
  header,
  className,
  ...props
}: HeaderCellProps<TData>) {
  const [open, setOpen] = useState<undefined | string>(undefined);
  const targetRef = useRef<HTMLDivElement>(null);

  const isResizingColumn = () =>
    header.getContext().table.getState().columnSizingInfo.isResizingColumn;
  const resizingColumn = isResizingColumn();

  useEffect(() => {
    if (resizingColumn) {
      document.body.style.cursor = "col-resize";
    } else {
      document.body.style.cursor = "default";
    }
  }, [resizingColumn]);

  const isDisplayColumn = getIsDisplayColumn(header.column);

  return (
    <CnPopover.Popover
      open={open != undefined}
      onOpenChange={(value) => !value && setOpen(undefined)}
    >
      <CnPopover.PopoverTrigger asChild>
        <Cell
          ref={targetRef}
          className={cn(
            "group relative min-h-[40px] select-none bg-transparent py-1.5 text-xs font-medium tracking-[0.01em] text-[var(--table-header-text)] [&_.table-header-label_svg]:hidden [&:last-of-type>[data-slot=resize-bar]]:hidden",
            isDisplayColumn
              ? ""
              : "hover:bg-subtle-bg/60 data-[state=open]:bg-subtle-bg/70",
            className,
          )}
          draggable={false}
          onClick={() => {
            if (isDisplayColumn) return;

            setOpen("menu");
          }}
          {...props}
        >
          <span className="table-header-label inline-flex items-center gap-1">
            {flexRender(header.column.columnDef.header, header.getContext())}
          </span>

          {header.column.getCanResize() && !isDisplayColumn && (
            <span
              className="absolute z-20 right-0 top-0 w-3 h-full translate-x-1/2 cursor-col-resize"
              onClick={(ev) => ev.stopPropagation()}
              onMouseDown={header.getResizeHandler()}
            >
              <span
                className={cn(
                  "inline-block h-full w-full bg-red/70 scale-x-0 opacity-0 transition-[transform,opacity]",
                  header.column.getIsResizing() && "scale-x-1 opacity-100",
                )}
              />
            </span>
          )}
        </Cell>
      </CnPopover.PopoverTrigger>

      {open === "menu" ? (
        <HeaderPopoverMenu header={header} setOpen={setOpen} />
      ) : open === "filter" ? (
        <FilterPopup header={header} setOpen={setOpen} />
      ) : null}
    </CnPopover.Popover>
  );
}

export { HeaderCell };
