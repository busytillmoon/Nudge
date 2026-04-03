# Table Abstraction System (DAW)

This document defines the architecture, workflow, and implementation rules for the custom TanStack Table abstraction used in this project (specifically within `features/table/` and `features/followers-analytics/components/table.tsx`).

---

## Architectural Overview

Our table system is a highly opinionated wrapper around `@tanstack/react-table` v8. It leverages CSS Grid for layout, providing a flexible, high-performance, and resizable table experience.

### Key Layers
1. **Definition Layer**: `createColumnHelper` and `columnBuilder.build()` for defining columns with rich metadata (`label`, `filterNode`, `filterMapper`, `sortKey`).
2. **Logic Layer**: `useReactTable` hook for state management and `mappedSortingState`/`mappedFilterState` for API compatibility.
3. **UI Layer**: `Table.Container` for rendering, `Table.ActionBar` for global controls, and `Table.HeaderCell`/`Table.Cell` for internal grid elements.

---

## Rules for AI Agents

### 1. Column Definition Pattern
Always use `createColumnHelper<TData>()` to ensure type safety and consistent metadata.

- **Required**: `id` and `label` (metadata).
- **Optional**: `filterNode`, `filterMapper`, `sortKey`, `header`, `cell`.

```typescript
const columnBuilder = createColumnHelper<TData>();
const { columns, mappedSortingState, mappedFilterState } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.field, {
    id: "fieldId",
    label: "Field Label", // MANDATORY in our abstraction
    sortKey: { asc: "field_asc", desc: "field_desc" }, // Enables sorting
    filterNode: ({ table, columnId }) => <MyFilter table={table} columnId={columnId} />, // Enables filtering
    filterMapper: ({ filterValue }) => ["apiParamName", filterValue.value[0]], // Maps to API
  })
]);
```

### 2. Implementation Workflow
1. **Define Types**: Create a `TData` type for the row structure.
2. **Build Columns**: Use the helper as shown above.
3. **State Management**: Use `useState` for `sorting` and `columnFilters`.
4. **Query Integration**: Pass `mappedSortingState(sort)` and `mappedFilterState(filter)` directly into your API/Query arguments.
5. **Instantiation**: Use `useReactTable` with `manualSorting: true` and `manualFiltering: true` for server-side operations.

### 3. Layout Requirements
- `Table.Container` MUST receive a `defaultColumnTemplate` (e.g., `"100px 1fr 200px"`). This provides the initial CSS Grid columns before the user resizes them.

## Sorting

### Sorting UI

The sorting UI is rendered through the header cells context menu. When a column has sorting enabled, users can click on the header cell to access a dropdown menu with sorting options (ascending/descending). The UI itself cannot be changed from this abstraction layer—to modify the sorting UI behavior, you must change the header cells context menu component directly.

### Enabling Sorting

To enable sorting for a column, add a `sortKey` property to the column definition.\
The `sortKey` must define both `asc` and `desc` values that will be sent to the API:

Example:

```typescript
const columnBuilder = createColumnHelper<TData>();

columnBuilder.accessorFn((row) => row.followers, {
  id: "followers",
  label: "Followers",
  sortKey: {
    asc: "followers_asc",
    desc: "followers_desc",
  },
  // ... other options
})
```

### Disabling Sorting

If `sortKey` is omitted from column defination, sorting will be disabled for that column.\

Example:

```typescript
const columnBuilder = createColumnHelper<TData>();

columnBuilder.accessorFn((row) => row.followers, {
  id: "followers",
  label: "Followers",
  // ... other options, omitting sortKey to disable sorting
})
```

### Consuming Sorting State

**1. Using `SortingState` from TanStack React Table**

Import `type SortingState` and manage the sorting state with `useState`. Pass it to the `useReactTable` hook:

```typescript
import { useEffect, useState } from "react";
import { SortingState } from "@tanstack/react-table";
import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";

const columnBuilder = createColumnHelper<TData>();

const { columns } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.followers, {
    id: "followers",
    label: "Followers",
    sortKey: { asc: "followers_asc", desc: "followers_desc" },
  }),
]);

function MyTable() {
  const [sort, setSort] = useState<SortingState>([]);

  useEffect(() => {
    console.log(sort); // [{ id: "followers", desc: true }]
  }, [sort]);

  const table = useReactTable({
    columns,
    data: myData,
    manualSorting: true,
    state: { sorting: sort },
    onSortingChange: setSort,
  });
}
```

**2. Using `mappedSortingState` from Column Helper**

The `mappedSortingState` function (returned from `columnBuilder.build()`) converts the TanStack sorting state into an API-compatible string using your defined `sortKey` mappings:

Example:

```typescript
import { useEffect, useState } from "react";
import { SortingState } from "@tanstack/react-table";
import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";

const columnBuilder = createColumnHelper<TData>();

const { columns, mappedSortingState } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.followers, {
    id: "followers",
    label: "Followers",
    sortKey: { asc: "followers_asc", desc: "followers_desc" },
  }),
]);

function MyTable() {
  const [sort, setSort] = useState<SortingState>([]);

  useEffect(() => {
    // Convert TanStack state to API-compatible string
    const apiSortKey = mappedSortingState(sort);
    // If sort = [{ id: "followers", desc: true }], then apiSortKey = "followers_desc"
    // If sort = [{ id: "followers", desc: false }], then apiSortKey = "followers_asc"
    // If sort = [], then apiSortKey = undefined
    console.log(apiSortKey);
  }, [sort]);

  const table = useReactTable({
    columns,
    data: myData,
    manualSorting: true,
    state: { sorting: sort },
    onSortingChange: setSort,
  });
}
```

---

## Filter

### Enabling Filtering

To enable filtering for a column, provide a `filterNode` property to the column definition.

Example:

```typescript
const columnBuilder = createColumnHelper<TData>();

columnBuilder.accessorFn((row) => row.status, {
  id: "status",
  label: "Status",
  filterNode: (props) => <CustomFilterView {...props} />,
})
```

### Disabling Filtering

If `filterNode` is omitted from column definition, filtering will be disabled for that column.

Example:

```typescript
const columnBuilder = createColumnHelper<TData>();

columnBuilder.accessorFn((row) => row.status, {
  id: "status",
  label: "Status",
  ...otherOptions, // omitting filterNode to disable filtering
})
```

### Filter UI / Filter Node

The `filterNode` is a React component that renders when the user clicks on the filter button from the header cell's context menu.\
This component receives props that can be used to interact with the filter state:

- `table`: The TanStack table instance
- `columnId`: The ID of the column being filtered
- `onClose`: A function to close the filter popup

- `setFilterValue`: A function - imported from `@/features/table/utils` - to set the filter value for the column

Example:

```typescript
import { FilterNodeProps } from "@/features/table/filter";
import { setFilterValue } from "@/features/table/utils";

const CustomFilterView: React.FC<FilterNodeProps<TData>> = ({ table, columnId, onClose }) => {
  const column = table.getColumn(columnId);

  const handleSelect = (value: string) => {
    setFilterValue(column, { type: "equals", value: [value] });
    onClose();
  };

  const handleClear = () => {
    column?.setFilterValue(undefined);
    onClose();
  };

  return (
    <div>
      <button onClick={() => handleSelect("active")}>Active</button>
      <button onClick={() => handleSelect("inactive")}>Inactive</button>
      <button onClick={handleClear}>Clear</button>
    </div>
  );
};

// Usage in column definition
columnBuilder.accessorFn((row) => row.status, {
  id: "status",
  label: "Status",
  filterNode: (props) => <CustomFilterView {...props} />,
})
```

### Consuming Filter State

**1. Using `ColumnFiltersState` from TanStack React Table**

Import `type ColumnFiltersState` and manage the filter state with `useState`. Pass it to the `useReactTable` hook:

```typescript
import { useEffect, useState } from "react";
import { ColumnFiltersState } from "@tanstack/react-table";
import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";

const columnBuilder = createColumnHelper<TData>();

const { columns } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.status, {
    id: "status",
    label: "Status",
    filterNode: (props) => <CustomFilterView {...props} />,
  }),
]);

function MyTable() {
  const [filter, setFilter] = useState<ColumnFiltersState>([]);

  useEffect(() => {
    console.log(filter); // [{ id: "columnId", value: { type: "equals", value: ["active"] } }]
  }, [filter]);

  const table = useReactTable({
    columns,
    data: myData,
    manualFiltering: true,
    state: { columnFilters: filter },
    onColumnFiltersChange: setFilter,
  });
}
```

**2. Using `mappedFilterState` from Column Helper**

The `mappedFilterState` function (returned from `columnBuilder.build()`) converts the TanStack filter state into an API-compatible object. The key-value pairs are derived from the `filterMapper` function of each column:

```typescript
import { useEffect, useState } from "react";
import { ColumnFiltersState } from "@tanstack/react-table";
import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";

const columnBuilder = createColumnHelper<TData>();

const { columns, mappedFilterState } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.status, {
    id: "status",
    label: "Status",
    filterNode: (props) => <CustomFilterView {...props} />,
    filterMapper: ({ filterValue }) => ["status_filter", filterValue.value[0]],
  }),
]);

function MyTable() {
  const [filter, setFilter] = useState<ColumnFiltersState>([]);

  useEffect(() => {
    console.log(filter); // [{ id: "status", value: { type: "equals", value: ["active"] } }]
    const apiFilters = mappedFilterState(filter);
    console.log(apiFilters); // { status_filter: "active" }
  }, [filter]);

  const table = useReactTable({
    columns,
    data: myData,
    manualFiltering: true,
    state: { columnFilters: filter },
    onColumnFiltersChange: setFilter,
  });
}
```

### FilterMapper

The `filterMapper` is a optional property passed to the column definition.\
This function is called when `mappedFilterState` is invoked and transforms the filter value into an API-compatible key-value pair.

The function receives two arguments:
- `columnId`: The ID of the column being filtered
- `filterValue`: A special object with properties `type` (e.g., "equals", "includes") and `value` (an array of selected values)

The function returns a tuple `[key, value]` where:
- `key` (index 0): The API parameter name
- `value` (index 1): The value to send to the API

Example:

```typescript
columnBuilder.accessorFn((row) => row.reward_system, {
  id: "reward_type",
  label: "Reward Type",
  filterNode: (props) => <CustomFilterView {...props} />,
  filterMapper: ({ columnId, filterValue }) => [
    "reward_system_filter",  // API parameter name
    filterValue.value[0],     // Selected value
  ],
})

// When user selects "raffle", mappedFilterState returns:
// { reward_system_filter: "raffle" }
```

If `filterMapper` is not provided, a default mapper is used that returns `[columnId, filterValue.value.join(",")]`.

## Pagination

Pagination is not directly part of the table abstraction, but we provide an example of how to implement infinite pagination with our table.

### Example: Paginated Table with Infinite Scroll

```typescript
import { useMemo, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";
import * as Table from "./table";

// 1. Define the data type
type TData = {
  id: string;
  name: string;
};

// 2. Create the fetch function
async function fetchData({ page }: { page: number }) {
  const res = await fetch(...);
  const json = await res.json();

  return json.result as {
    items: TData[];
    total: number;
    page: number;
    limit: number;
  };
}

function useDataQuery() {
  return useInfiniteQuery({
    queryKey: ["items"],
    queryFn: ({ pageParam }) => fetchItems({ page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.items.length < lastPage.limit) return undefined;
      return lastPage.page + 1;
    },
  });
}

const columnBuilder = createColumnHelper<TData>();

const { columns } = columnBuilder.build([
  columnBuilder.accessorFn(...),
]);

// 5. Create the table component
function Table() {
  const query = useDataQuery();

  // Flatten paginated data using useMemo
  const data = useMemo(() => {
    if (!query.data) return [];

    return query.data.pages.flatMap((page) => page.items);
  }, [query.data]);

  const table = useReactTable({
    columns,
    data,
  });

  const isInitialLoading = query.isLoading && !query.data;
  const isEmpty = data.length === 0;

  return (
    <Table.Container
      className="h-[470px]" // Fixed height table just for example
      defaultColumnTemplate="1fr 1fr ..."
      table={table}
      isLoading={isInitialLoading}
      error={itemsQuery.error ? "Error loading items." : undefined}
    >
      {/* Pagination bar passed as children */}
      {itemsQuery.hasNextPage ? (
        <li
          ref={loadMoreRef}
          className="col-span-full pt-8 pb-12 flex items-center justify-center"
        >
          <button onClick={() => query.fetchNextPage()}>Load More</button>
        </li>
      ) : isEmpty ? (
        <li className="col-span-full pt-8 pb-12 flex items-center justify-center text-xs text-tertiary-text">
          Nothing here yet
        </li>
      ) : null}
    </Table.Container>
  );
}
```

## Header

### Header Row UI

The header row is the container for all header cells. It cannot be customized at this time.

### Header Cell UI

The header cell can be customized by passing a `headerCellClassName` prop to `Table.Container`:

```typescript
<Table.Container
  table={table}
  defaultColumnTemplate="1fr 1fr"
  headerCellClassName="bg-gray-100 font-bold"
/>
```

### Header Menu UI

The header menu is the context menu for all header cells. It cannot be customized at this time.

## Row (Body Row)

### Row UI

The body row can be customized by passing a `rowClassName` prop to `Table.Container`:

```typescript
<Table.Container
  table={table}
  defaultColumnTemplate="1fr 1fr"
  rowClassName="hover:bg-gray-50"
/>
```

### Row Cell UI

The body cell can be customized by passing a `bodyCellClassName` prop to `Table.Container`:

```typescript
<Table.Container
  table={table}
  defaultColumnTemplate="1fr 1fr"
  bodyCellClassName="px-4 py-2"
/>
```

---

## Rules for Humans

### 1. Common Patterns & Best Practices

#### Display-Only Columns
Use `columnBuilder.display()` for columns that don't map to data (e.g., action buttons, checkboxes).
- **Behavior**: These do NOT have a pop-up menu for hiding/filtering, are not resizable by default, and have no hover states in the header.
- **Example**:
```typescript
columnBuilder.display({
  id: "actions",
  label: "Actions",
  cell: ({ row }) => <Button onClick={() => handleAction(row.original)} />
})
```

#### Expanded Rows
The `Table.Container` supports nested row rendering.
- **Requirement**: Pass `expandedRows` (array of row IDs) and `renderExpandedRow` function.
- **Workflow**: Manage a local state for which row IDs are expanded.

```typescript
<Table.Container
  table={table}
  expandedRows={expandedRowIds}
  renderExpandedRow={({ data }) => <Details data={data} />}
  defaultColumnTemplate="..."
/>
```

#### Resizing Logic
Resizing is handled automatically via CSS Grid and local storage (or state).
- **Why `defaultColumnTemplate`?**: It defines the initial ratios. If users haven't resized yet, this template is used. Once they resize, the `columnSizing` state takes over and generates a pixel-based template.

### 2. Filtering & Mapping
- **`filterNode`**: If provided, it marks the column as filterable. It should usually render a `Faceted.Content` or a custom filter UI.
- **`filterMapper`**: This is critical for server-side filtering. It converts the internal `FilterValue` object (which uses a unique `Brand` symbol for type safety) into a key-value pair for your API call.

### 3. Column Metadata Recap
- **`label`**: Required for the `GlobalFilterView` (the "active filters" bar).
- **`sortKey`**: If missing, sorting is disabled for that column.
- **`filterNode`**: If missing, filtering is disabled for that column.

---

## Detailed Feature Examples

### Custom Filter (Faceted)
```typescript
filterNode: ({ table, columnId }) => (
  <Faceted.Content
    table={table}
    columnId={columnId}
    items={[
      { id: "all", label: "All", type: "clear" },
      { label: "Active", value: "active" },
    ]}
  />
)
```

### Resizing Constraints
Columns use `columnResizeMode: "onChange"` by default in our `useReactTable`. Ensure headers have a `Resizer` component (usually handled inside `HeaderCell`).

### Sorting Logic
The `mappedSortingState` converts `[{ id: 'name', desc: true }]` into `'name_desc'` (using the mapping provided in `sortKey`), which is what our backends typically expect.
