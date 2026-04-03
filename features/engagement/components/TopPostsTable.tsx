"use client";

import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupCell } from "@/features/table/table";
import { AppliedFilterRow } from "@/features/table/filter/filter";
import { GlobalFiltersPopover } from "@/features/table/filter/filter";
import {
  CalendarIcon,
  HeartIcon,
  MessageCircleIcon,
  Repeat2Icon,
  BookmarkIcon,
  EyeIcon,
  FileTextIcon,
} from "@/components/icons";
import { useMemo, useState } from "react";
import type * as Ttable from "@tanstack/react-table";
import { getMockTopPosts, type TTopPost } from "../mock-api";
import { formatCompactNumber as utilFormatCompactNumber } from "@/lib/utils";

function formatCompactNumber(num: number) {
  if (num < 999) return String(num);
  return utilFormatCompactNumber(num, 1);
}

const columnBuilder = createColumnHelper<TTopPost>();

const { columns: topPostColumns } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.bodyPreview, {
    id: "bodyPreview",
    label: "Post",
    enableHiding: false,
    header: () => (
      <span className="flex items-center gap-1.5">
        <FileTextIcon className="size-[12px]" />
        Post
      </span>
    ),
    cell: (props) => (
      <span className="text-primary-text truncate block max-w-[280px]" title={props.getValue()}>
        {props.getValue()}
      </span>
    ),
  }),

  columnBuilder.accessorFn((row) => row.date, {
    id: "date",
    label: "Date",
    sortKey: { asc: "date_asc", desc: "date_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <CalendarIcon className="size-[12px]" />
        Date
      </span>
    ),
    cell: (props) => props.getValue(),
  }),

  columnBuilder.accessorFn((row) => row.views, {
    id: "views",
    label: "Views",
    sortKey: { asc: "views_asc", desc: "views_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <EyeIcon className="size-[12px]" />
        Views
      </span>
    ),
    cell: (props) => {
      const val = props.getValue();
      return (
        <PopupCell popup={new Intl.NumberFormat("en").format(val)}>
          {formatCompactNumber(val)}
        </PopupCell>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.likes, {
    id: "likes",
    label: "Likes",
    sortKey: { asc: "likes_asc", desc: "likes_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <HeartIcon className="size-[12px]" />
        Likes
      </span>
    ),
    cell: (props) => {
      const val = props.getValue();
      return (
        <PopupCell popup={new Intl.NumberFormat("en").format(val)}>
          {formatCompactNumber(val)}
        </PopupCell>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.replies, {
    id: "replies",
    label: "Replies",
    sortKey: { asc: "replies_asc", desc: "replies_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <MessageCircleIcon className="size-[12px]" />
        Replies
      </span>
    ),
    cell: (props) => {
      const val = props.getValue();
      return (
        <PopupCell popup={new Intl.NumberFormat("en").format(val)}>
          {formatCompactNumber(val)}
        </PopupCell>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.reposts, {
    id: "reposts",
    label: "Reposts",
    sortKey: { asc: "reposts_asc", desc: "reposts_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <Repeat2Icon className="size-[12px]" />
        Reposts
      </span>
    ),
    cell: (props) => {
      const val = props.getValue();
      return (
        <PopupCell popup={new Intl.NumberFormat("en").format(val)}>
          {formatCompactNumber(val)}
        </PopupCell>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.saves, {
    id: "saves",
    label: "Saves",
    sortKey: { asc: "saves_asc", desc: "saves_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <BookmarkIcon className="size-[12px]" />
        Saves
      </span>
    ),
    cell: (props) => {
      const val = props.getValue();
      return (
        <PopupCell popup={new Intl.NumberFormat("en").format(val)}>
          {formatCompactNumber(val)}
        </PopupCell>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.engagementRate, {
    id: "engagementRate",
    label: "Eng. rate",
    sortKey: { asc: "engagement_rate_asc", desc: "engagement_rate_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <HeartIcon className="size-[12px]" />
        Eng. rate
      </span>
    ),
    cell: (props) => `${props.getValue().toFixed(1)}%`,
  }),
]);

export function TopPostsTable() {
  const [sort, setSort] = useState<Ttable.SortingState>([]);
  const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

  /** Replace with: useTopPostsQuery(handle) */
  const data = useMemo(() => getMockTopPosts(), []);

  const table = useReactTable({
    columns: topPostColumns,
    data,
    state: {
      sorting: sort,
      columnFilters: filter,
    },
    onSortingChange: setSort,
    onColumnFiltersChange: setFilter,
  });

  const isEmpty = data.length === 0;

  return (
    <>
      <div className="flex items-center justify-between mb-2 px-2 gap-x-2">
        <AppliedFilterRow table={table} />
        <div className="flex items-center gap-x-2">
          <GlobalFiltersPopover table={table} />
          <Table.ViewButton table={table} />
        </div>
      </div>

      <Table.Container
        className="max-h-[470px]"
        defaultColumnTemplate="minmax(200px,1fr) 100px 90px 80px 90px 90px 80px 90px"
        table={table}
      >
        {isEmpty ? (
          <li className="col-span-full pt-24 flex items-center justify-center text-xs text-tertiary-text">
            Nothing here yet
          </li>
        ) : null}
      </Table.Container>
    </>
  );
}
