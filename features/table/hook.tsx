import type * as Ttable from "@tanstack/react-table";
import {
  useReactTable as useReactTableBase,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
} from "@tanstack/react-table";
import { customFilterFn } from "./utils";

type Opts<T> = {} & Omit<
  Ttable.TableOptions<T>,
  "getCoreRowModel" | "filterFns"
>;

function useReactTable<T>({ defaultColumn, ...opts }: Opts<T>) {
  return useReactTableBase({
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    defaultColumn: {
      enableResizing: true,
      enableSorting: false,
      enableHiding: true,
      enableColumnFilter: false,
      filterFn: "customFilterFn",
      ...defaultColumn,
    },
    filterFns: {
      customFilterFn: customFilterFn,
    },
    ...opts,
  });
}

export { useReactTable };
