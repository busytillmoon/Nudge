import { createColumnHelper as createColumnHelperBase } from "@tanstack/react-table";
import { FilterNodeProps } from "./filter/filter";
import type * as Ttable from "@tanstack/react-table";

declare module "@tanstack/react-table" {
  interface FilterFns {
    customFilterFn: Ttable.FilterFn<unknown>;
  }
}

const Brand = Symbol.for("CustomFilterValue");

type FilterValue =
  | {
      [Brand]: true;
      type: "equals";
      value: [string];
    }
  | {
      [Brand]: true;
      type: "includes";
      value: [string];
    }
  | {
      [Brand]: true;
      type: "number-range";
      value: [string, string]; // [min, max] - empty string means unbounded
    }
  | {
      [Brand]: true;
      type: "in-array";
      value: string[]; // Array of values to match
    };

const isFilterValue = (value: unknown): value is FilterValue => {
  if (value && typeof value === "object" && Brand in value) {
    return true;
  }

  return false;
};

const customFilterFn: Ttable.FilterFn<unknown> = (
  row,
  columnId,
  filterValue
) => {
  if (!isFilterValue(filterValue)) {
    console.warn("ignoring filter value, unknown filter value received", {
      row,
      columnId,
      filterValue,
    });
    return true;
  }

  const { type, value } = filterValue;
  const rowValue = row.getValue(columnId);

  switch (type) {
    case "equals": {
      return value[0] === rowValue;
    }
    case "includes": {
      return String(rowValue).includes(value[0]);
    }
    case "number-range": {
      const num = Number(rowValue);
      const [minStr, maxStr] = value;
      const min = minStr ? Number(minStr) : -Infinity;
      const max = maxStr ? Number(maxStr) : Infinity;
      return num >= min && num <= max;
    }
    case "in-array": {
      // Check if row value is in the selected values array
      return filterValue.value.includes(String(rowValue));
    }
    default: {
      return false;
    }
  }
};

const createFilterValue = (filterValue: Omit<FilterValue, typeof Brand>) => {
  const withBranding = {
    [Brand]: true,
    ...filterValue,
  } as FilterValue;

  return withBranding;
};

const setFilterValue = <TData, TValue>(
  column: Ttable.Column<TData, TValue> | undefined,
  filterValue: Omit<FilterValue, typeof Brand>
) => {
  if (!column) return;

  const withBranding = createFilterValue(filterValue);

  column.setFilterValue(withBranding);
};

function getIsDisplayColumn<TData, TValue>(
  column: Ttable.Column<TData, TValue>
) {
  return (
    !("accessorKey" in column.columnDef) && !("accessorFn" in column.columnDef)
  );
}

function getMeta<TData, TValue>(
  column: Ttable.Column<TData, TValue> | undefined,
  metaKey: string
) {
  const meta = column?.columnDef.meta as undefined | Record<string, unknown>;

  return meta && typeof meta === "object" && metaKey in meta && meta[metaKey];
}

type DefaultColumnMeta<TData> = {
  label: string;
  filterNode?: React.FC<FilterNodeProps<TData>>;
  sortKey?: {
    asc: string;
    desc: string;
  };
};

function createColumnHelper_DEPRICATED<
  TData,
  TMeta extends undefined | Record<string, unknown> = undefined
>() {
  type ColumnMeta = TMeta extends undefined ? DefaultColumnMeta<TData> : TMeta;

  type AccessorFn = <
    TAccessor extends Ttable.AccessorFn<TData>,
    TValue extends TAccessor extends Ttable.AccessorFn<TData, infer R>
      ? R
      : never
  >(
    fn: TAccessor,
    column: Omit<Ttable.DisplayColumnDef<TData, TValue>, "meta"> & {
      id: string;
      meta: ColumnMeta;
    }
  ) => Ttable.AccessorFnColumnDef<TData, TValue>;

  type DisplayFn = (
    column: Omit<Ttable.DisplayColumnDef<TData>, "meta"> & {
      id: string;
      meta: ColumnMeta;
    }
  ) => Ttable.DisplayColumnDef<TData, unknown>;

  const base = createColumnHelperBase<TData>();

  const accessorFn: AccessorFn = (fn, column) => base.accessor(fn, column);
  const display: DisplayFn = (column) => base.display(column);

  return {
    accessorFn,
    display,
    group: base.group,
  };
}

type FilterMapper = (args: {
  columnId: string;
  filterValue: FilterValue;
}) => [string, string][] | [string, string];

function createColumnHelper<TData>() {
  type ColumnDef<TValue = unknown> = Omit<
    Ttable.DisplayColumnDef<TData, TValue>,
    "id" | "meta" | "enableSorting" | "enableColumnFilter"
  > & {
    meta?: Record<string, unknown>;
    id: string;
    label: string;
    filterNode?: React.FC<FilterNodeProps<TData>>;
    filterMapper?: FilterMapper;
    sortKey?: {
      asc: string;
      desc: string;
    };
  };

  const base = createColumnHelperBase<TData>();

  const defaultFilterMapper: FilterMapper = ({ columnId, filterValue }) => {
    // Handle number-range filter type with _gte/_lte suffixes
    if (filterValue.type === "number-range") {
      const [min, max] = filterValue.value;
      return [
        [`${columnId}_gte`, min],
        [`${columnId}_lte`, max],
      ];
    }

    // Default: join values with comma
    return [columnId, filterValue.value.join(",")];
  };

  const accessorFn = <TValue,>(
    fn: Ttable.AccessorFn<TData, TValue>,
    columnDef: ColumnDef<TValue>
  ) => {
    const { label, filterNode, sortKey, meta, filterMapper, ...rest } =
      columnDef;

    return base.accessor(fn, {
      ...rest,
      enableSorting: sortKey ? true : false,
      enableColumnFilter: filterNode ? true : false,
      meta: {
        ...meta,
        label,
        sortKey,
        filterNode,
        filterMapper: filterMapper ?? defaultFilterMapper,
      },
    });
  };

  const display = (columnDef: ColumnDef) => {
    const { label, meta, ...rest } = columnDef;
    return base.display({
      ...rest,
      meta: {
        ...meta,
        label,
      },
    });
  };

  const build = (columns: Ttable.DisplayColumnDef<TData, any>[]) => {
    const sortingMap: Record<
      string,
      undefined | { asc: string; desc: string }
    > = Object.fromEntries(
      columns.map(({ id, meta }) => [id, (meta as any)?.sortKey])
    );

    const mappedSortingState = (sorting: Ttable.SortingState) => {
      const sortState = sorting.at(0);
      if (!sortState) return undefined;

      return sortingMap[sortState.id]?.[sortState.desc ? "desc" : "asc"];
    };

    const filtersMap: Record<string, FilterMapper | undefined> =
      Object.fromEntries(
        columns.map(({ id, meta }) => [id, (meta as any)?.filterMapper])
      );

    const mappedFilterState = (filters: Ttable.ColumnFiltersState) => {
      const entries: [string, string][] = [];

      filters.forEach((filter) => {
        const filterValue = filter.value;
        if (!isFilterValue(filterValue)) return;

        const filterMapper = filtersMap[filter.id] ?? defaultFilterMapper;
        const result = filterMapper({ columnId: filter.id, filterValue });

        // Check if result is array of tuples or single tuple
        if (Array.isArray(result[0])) {
          entries.push(...(result as [string, string][]));
        } else {
          entries.push(result as [string, string]);
        }
      });

      // Filter out empty values in a separate step for clarity
      const nonEmptyEntries = entries.filter(([_key, value]) => value !== "");

      return Object.fromEntries(nonEmptyEntries);
    };

    return {
      columns,
      sortingMap,
      mappedSortingState,
      filtersMap,
      mappedFilterState,
    };
  };

  return {
    accessorFn,
    display,
    build,
  };
}

function getColumnLabel<TData>(table: Ttable.Table<TData>, columnId: string) {
  const columnMeta = table.getColumn(columnId)?.columnDef.meta as
    | Record<string, undefined>
    | undefined;

  return columnMeta?.label;
}

function getVisibilityCategory<TData, TValue>(
  column: Ttable.Column<TData, TValue> | undefined
): string {
  const category = getMeta(column, "visibilityCategory");
  return typeof category === "string" ? category : "Overview";
}

function numericSorter<TRow>(
  rowA: Ttable.Row<TRow>,
  rowB: Ttable.Row<TRow>,
  columnId: string
) {
  const parse = (v: unknown) => {
    const n = typeof v === "number" ? v : Number(v);
    return isNaN(n) ? null : n;
  };

  const a = parse(rowA.getValue(columnId));
  const b = parse(rowB.getValue(columnId));

  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;

  return a - b;
}

export { getColumnLabel, getVisibilityCategory, numericSorter };

export {
  customFilterFn,
  createFilterValue,
  setFilterValue,
  getIsDisplayColumn,
  getMeta,
  isFilterValue,
  createColumnHelper_DEPRICATED,
  createColumnHelper as createColumnHelper,
};
export type { DefaultColumnMeta, FilterMapper };
