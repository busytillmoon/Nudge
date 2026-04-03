import { Input } from "@/components/ui/input";
import { PopoverContent } from "@/components/ui/popover";
import { getMeta, isFilterValue, setFilterValue } from "@/features/table/utils";
import type * as Ttable from "@tanstack/react-table";

function IncludesFilter<TData>({
  table,
  columnId,
}: {
  table: Ttable.Table<TData>;
  columnId: string;
}) {
  const column = table.getColumn(columnId);
  const value = (() => {
    const filterValue = column?.getFilterValue();
    if (!isFilterValue(filterValue)) {
      return "";
    }

    return filterValue.value[0] ?? "";
  })();
  const label = getMeta(column, "label") ?? column?.id;

  const setValue = (value: string) => {
    if (value.length === 0) {
      column?.setFilterValue(undefined);
      return;
    }
    setFilterValue(column, {
      type: "includes",
      value: [value],
    });
  };

  return (
    <PopoverContent className="p-2 border-subtle-border bg-secondary-bg">
      <p className="text-sm mb-2">Search in {String(label)}</p>
      <Input
        placeholder="Search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />

      <div role="spacer" className="h-3" />
    </PopoverContent>
  );
}

export { IncludesFilter };
