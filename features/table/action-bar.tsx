import * as CnSelect from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type * as Ttable from "@tanstack/react-table";
import { SearchIcon } from "@/components/icons";
import { useState } from "react";
import { Select } from "./select";
import { getColumnLabel } from "./utils";
import { GlobalVisiblePopover } from "./visible";

type ActionBarProps<TData> = {
  table: Ttable.Table<TData>;
  showSearchText?: boolean;
  onSearchTextChange?: (value: string) => void;
  facetedFilters?: React.ReactNode;
  globalFilterView?: React.ReactNode;
};

function ActionBar<TData>({
  table,
  showSearchText,
  onSearchTextChange,
  facetedFilters,
  globalFilterView,
}: ActionBarProps<TData>) {
  const [columnId, setColumnId] = useState(
    () => table.getAllColumns().at(0)?.id ?? "undefined"
  );
  const columns = table.getAllColumns().map((column) => {
    return column.id;
  });

  return (
    <>
      <div className="flex gap-3">
        {showSearchText && (
          <div className="flex group">
            <label className="relative">
              <SearchIcon className="absolute top-1/2 left-2 -translate-y-1/2 size-[0.8em] z-10" />

              <input
                type="text"
                className={cn(
                  "!shadow-none outline-none outline-0 text-sm h-full pl-8 rounded-md rounded-r-none"
                )}
                placeholder={`Search in ${
                  getColumnLabel(table, columnId) ?? columnId
                }`}
                value={String(
                  table.getColumn(columnId)?.getFilterValue() ?? ""
                )}
                onChange={(e) => {
                  const value = e.target.value;
                  table.getColumn(columnId)?.setFilterValue(value);
                  void onSearchTextChange;
                }}
              />
            </label>

            <CnSelect.Select
              value={columnId}
              onValueChange={(value) => setColumnId(value)}
            >
              <CnSelect.SelectTrigger className="bg-[#1E1E1E] rounded-l-none border-none hover:bg-[#23262E] h-auto py-0">
                <CnSelect.SelectChevronDown className="size-[0.8em]" />
              </CnSelect.SelectTrigger>

              <CnSelect.SelectContent>
                {columns.map((value) => (
                  <Select.Item key={value} value={value}>
                    {getColumnLabel(table, value) ?? value}
                  </Select.Item>
                ))}
              </CnSelect.SelectContent>
            </CnSelect.Select>
          </div>
        )}

        {facetedFilters}
        {facetedFilters ? null : globalFilterView}

        <div className="ml-auto">
          <GlobalVisiblePopover table={table} />
        </div>
      </div>

      <div className="empty:hidden">
        {facetedFilters ? globalFilterView : null}
      </div>
    </>
  );
}

export { ActionBar };
