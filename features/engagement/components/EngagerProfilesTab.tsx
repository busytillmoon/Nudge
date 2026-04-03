"use client";

import { ArrowLabelIcon } from "@/components/icons/arrow-label";
import { BrainIcon } from "@/components/icons/brain-icon";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupCell } from "@/features/table/table";
import { createColumnHelper } from "@/features/table/utils";
import { Faceted } from "@/features/table/filter/faceted-filter";
import { GlobalFiltersPopover, AppliedFilterRow } from "@/features/table/filter/filter";
import {
  Building2Icon,
  ChartNoAxesColumnIncreasingIcon,
  ExternalLinkIcon,
  HeartIcon,
  UserRoundIcon,
} from "@/components/icons";
import { useMemo, useState } from "react";
import type * as Ttable from "@tanstack/react-table";
import { getMockEngagers, type TEngagerProfile } from "../mock-api";
import { formatCompactNumber as utilFormatCompactNumber } from "@/lib/utils";
import { DonutChart } from "@/app/data-room/community/components/DonutChart";

function formatCompactNumber(num: number) {
  if (num < 999) return String(num);
  return utilFormatCompactNumber(num, 1);
}

function formatTagAsHashtag(tag: string) {
  const normalized = String(tag ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `#${normalized || "unknown"}`;
}

const columnBuilder = createColumnHelper<TEngagerProfile>();

const { columns: engagerProfileColumns } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.username, {
    id: "username",
    label: "Username",
    sortKey: { asc: "username_asc", desc: "username_desc" },
    enableHiding: false,
    header: () => (
      <span className="flex items-center gap-1.5">
        <UserRoundIcon className="size-[12px]" />
        Username
      </span>
    ),
    cell: (props) => {
      const username = props.getValue();
      return (
        <div className="flex items-center">
          <UserRoundIcon className="text-tertiary-text size-[18px] bg-subtle-bg rounded-full p-1" />
          <span className="ml-1.5">@{username}</span>
          <button
            className="hover:bg-black hover:bg-opacity-10 rounded-sm ml-auto size-[1.8em] flex items-center justify-center"
            onClick={() => window.open(`https://x.com/${username}`, "_blank")}
          >
            <ExternalLinkIcon className="size-[60%]" />
          </button>
        </div>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.company, {
    id: "company",
    label: "Company",
    header: () => (
      <span className="flex items-center gap-1.5">
        <Building2Icon className="size-[12px]" />
        Company
      </span>
    ),
    cell: (props) => props.getValue(),
  }),

  columnBuilder.accessorFn((row) => row.tag, {
    id: "tag",
    label: "Tag",
    filterNode: (props) => (
      <Faceted.Content
        {...props}
        items={[
          { id: "all", label: "All", type: "clear" },
          { label: "Whale", value: "whale" },
          { label: "VC", value: "vc" },
          { label: "Shrimp", value: "shrimp" },
          { label: "KOL", value: "kol" },
        ]}
      />
    ),
    filterMapper: ({ filterValue }) => ["tag", filterValue.value[0]],
    header: () => (
      <span className="flex items-center gap-1.5">
        <ArrowLabelIcon className="size-[12px]" />
        Tag
      </span>
    ),
    cell: (props) => {
      const tag = props.getValue();
      return <span className="text-sm text-primary-text">{formatTagAsHashtag(tag)}</span>;
    },
  }),

  columnBuilder.accessorFn((row) => row.totalEngagements, {
    id: "totalEngagements",
    label: "Total engagements",
    sortKey: {
      asc: "total_engagements_asc",
      desc: "total_engagements_desc",
    },
    header: () => (
      <span className="flex items-center gap-1.5">
        <HeartIcon className="size-[12px]" />
        Engagements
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

  columnBuilder.accessorFn((row) => row.followers, {
    id: "followers",
    label: "Followers",
    sortKey: { asc: "followers_asc", desc: "followers_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <ArrowLabelIcon className="size-[12px]" />
        Followers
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

  columnBuilder.accessorFn((row) => row.smarts, {
    id: "smarts",
    label: "Smarts",
    sortKey: { asc: "smarts_asc", desc: "smarts_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <BrainIcon className="size-[12px]" />
        Smarts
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

  columnBuilder.accessorFn((row) => row.average_views, {
    id: "average_views",
    label: "Avg Views",
    sortKey: { asc: "average_views_asc", desc: "average_views_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <ChartNoAxesColumnIncreasingIcon className="size-[12px]" />
        Avg Views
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
]);

export function EngagerProfilesTab() {
  const [sort, setSort] = useState<Ttable.SortingState>([]);
  const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

  /** Replace with: useEngagersQuery(handle) */
  const data = useMemo(() => getMockEngagers(), []);

  /** Aggregate engagement by tag for donut chart */
  const engagementByTag = useMemo((): Record<string, number> => {
    const byTag: Record<string, number> = {};
    for (const e of data) {
      const tag = String(e.tag).charAt(0).toUpperCase() + String(e.tag).slice(1);
      byTag[tag] = (byTag[tag] ?? 0) + e.totalEngagements;
    }
    return byTag;
  }, [data]);

  const table = useReactTable({
    columns: engagerProfileColumns,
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
      <div className="mb-4">
        <DonutChart
          data={engagementByTag}
          title="Engagement by tag"
          showTitle={true}
        />
      </div>
      <div className="flex items-center justify-between mb-2 px-2 gap-x-2">
        <AppliedFilterRow table={table} />
        <div className="flex items-center gap-x-2">
          <GlobalFiltersPopover table={table} />
          <Table.ViewButton table={table} />
        </div>
      </div>

      <Table.Container
        className="max-h-[470px]"
        defaultColumnTemplate="200px 120px 100px 120px 1fr 1fr 1fr"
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
