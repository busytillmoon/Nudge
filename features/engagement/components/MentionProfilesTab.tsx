"use client";

import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupCell } from "@/features/table/table";
import { AppliedFilterRow } from "@/features/table/filter/filter";
import { GlobalFiltersPopover } from "@/features/table/filter/filter";
import {
  MessageCircleIcon,
  DollarSignIcon,
  UserRoundIcon,
  ExternalLinkIcon,
} from "@/components/icons";
import { useMemo, useState } from "react";
import type * as Ttable from "@tanstack/react-table";
import { formatCompactNumber as utilFormatCompactNumber } from "@/lib/utils";
import { getMockMentionedAccounts, type TMentionedAccount } from "../mock-api";
import { DonutChart } from "@/app/data-room/community/components/DonutChart";

function formatCompactNumber(num: number) {
  if (num < 999) return String(num);
  return utilFormatCompactNumber(num, 1);
}

const columnBuilder = createColumnHelper<TMentionedAccount>();

const { columns: mentionProfileColumns } = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.account, {
    id: "account",
    label: "Account",
    sortKey: { asc: "account_asc", desc: "account_desc" },
    enableHiding: false,
    header: () => (
      <span className="flex items-center gap-1.5">
        <UserRoundIcon className="size-[12px]" />
        Account
      </span>
    ),
    cell: (props) => {
      const account = props.getValue();
      const handle = account.startsWith("@") ? account : `@${account}`;
      return (
        <div className="flex items-center">
          <UserRoundIcon className="text-tertiary-text size-[18px] bg-subtle-bg rounded-full p-1" />
          <span className="ml-1.5">{handle}</span>
          <button
            className="hover:bg-black hover:bg-opacity-10 rounded-sm ml-auto size-[1.8em] flex items-center justify-center"
            onClick={() =>
              window.open(`https://x.com/${account.replace("@", "")}`, "_blank")
            }
          >
            <ExternalLinkIcon className="size-[60%]" />
          </button>
        </div>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.totalMentions, {
    id: "totalMentions",
    label: "Total mentions",
    sortKey: { asc: "total_mentions_asc", desc: "total_mentions_desc" },
    header: () => (
      <span className="flex items-center gap-1.5">
        <MessageCircleIcon className="size-[12px]" />
        Total mentions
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

  columnBuilder.accessorFn((row) => row.totalSymbolMention, {
    id: "totalSymbolMention",
    label: "Symbol mentions",
    sortKey: {
      asc: "total_symbol_mention_asc",
      desc: "total_symbol_mention_desc",
    },
    header: () => (
      <span className="flex items-center gap-1.5">
        <DollarSignIcon className="size-[12px]" />
        Symbol mentions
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

export function MentionProfilesTab() {
  const [sort, setSort] = useState<Ttable.SortingState>([]);
  const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

  /** Replace with: useMentionedAccountsQuery(handle) */
  const data = useMemo(() => getMockMentionedAccounts(), []);

  /** Mention distribution by account for donut chart */
  const mentionByAccount = useMemo((): Record<string, number> => {
    const byAccount: Record<string, number> = {};
    for (const m of data) {
      const name = m.account.startsWith("@") ? m.account : `@${m.account}`;
      byAccount[name] = m.totalMentions;
    }
    return byAccount;
  }, [data]);

  const table = useReactTable({
    columns: mentionProfileColumns,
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
          data={mentionByAccount}
          title="Mentions by account"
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
        defaultColumnTemplate="200px 140px 140px"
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
