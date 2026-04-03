import type * as Ttable from "@tanstack/react-table";
import type { SortOption } from "./types";

export function getCurrentSortValue<TData>(
  table: Ttable.Table<TData> | null | undefined,
  sortOptions: SortOption[]
): string {
  const currentSort = table?.getState().sorting?.[0];
  return (
    sortOptions.find(
      (option) =>
        option.columnId === currentSort?.id && option.desc === (currentSort?.desc ?? true)
    )?.value ?? sortOptions[0]?.value ?? ""
  );
}

export function applySortOption<TData>(
  table: Ttable.Table<TData> | null | undefined,
  value: string,
  sortOptions: SortOption[]
) {
  const selected = sortOptions.find((option) => option.value === value);
  if (!selected || !table) return;
  table.setSorting([{ id: selected.columnId, desc: selected.desc }]);
}
