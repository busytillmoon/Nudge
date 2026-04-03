import { Loader4Icon } from "@/components/icons/loader-4-icon";
import { Network1Icon } from "@/components/icons/network-1-icon";
import { RadioTowerIcon } from "@/components/icons/radio-tower-icon";
import { RewardMedalIcon } from "@/components/icons/reward-broch-icon";
import { TrophyIcon } from "@/components/icons/trophy-icon";
import { GlobalFiltersPopover } from "@/features/table/filter/filter";
import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";
import { useObserver } from "@/hooks/use-observer";
import { useUser } from "@/lib/auth/context/user-context";
import {
  cn,
  formatCompactNumber as util_formatCompactNumber,
} from "@/lib/utils";
import type * as Ttable from "@tanstack/react-table";
import { ClockIcon, UsersRoundIcon } from "@/components/icons";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Faceted } from "@/features/table/filter/faceted-filter";
import { NumberFilter } from "@/features/table/filter/number-filter";
import { AppliedFilterRow } from "../../table/filter/filter";
import * as Table from "../../table/table";
import { useFollowersCampaignsQuery } from "../api";

const formatCompactNumber = (x: number) => {
  if (x < 1000) {
    return x;
  }

  return util_formatCompactNumber(x);
};

export type TFollowerCampaign = {
  launched: string;
  campaign: string;
  campaign_type: string;
  participants: number;
  completed: number;
  total: number;
  reward: number;
  status: string;
};

const columnBuilder = createColumnHelper<TFollowerCampaign>();

const {
  columns: followerCampaignColumns,
  mappedSortingState,
  mappedFilterState,
} = columnBuilder.build([
  columnBuilder.accessorFn((row) => row.launched, {
    id: "launch",
    label: "Launch",
    sortKey: {
      asc: "launched_asc",
      desc: "launched_desc",
    },
    header: () => {
      return (
        <span className="flex items-center">
          <ClockIcon className="size-[1em] mr-1 shrink-0" />
          Launch
        </span>
      );
    },
    cell: (props) => {
      const launched = props.getValue();

      return <span>{new Date(launched).toLocaleDateString("in")}</span>;
    },
  }),

  columnBuilder.accessorFn((row) => row.campaign, {
    id: "campaign",
    label: "Campaign",
    enableHiding: false,
    header: () => {
      return (
        <span className="flex items-center">
          <RadioTowerIcon className="size-[1em] mr-1 shrink-0" />
          Campaign
        </span>
      );
    },
    cell: (props) => {
      const campaign = props.getValue();

      return (
        <span className="whitespace-nowrap truncate" title={campaign}>
          {campaign}
        </span>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.campaign_type, {
    id: "distribution",
    label: "Distribution",
    filterNode: ({ table, columnId, onClose, ...rest }) => (
      <Faceted.Content
        table={table}
        columnId={columnId}
        onClose={onClose}
        items={[
          {
            id: "all",
            label: "All",
            type: "clear",
          },
          {
            label: "Raffle",
            value: "raffle",
          },
          {
            label: "FCFS",
            value: "first_come",
          },
          {
            label: "Targeted",
            value: "targeted",
          },
          {
            label: "Custom rewards",
            value: "custom",
          },
        ]}
        {...rest}
      />
    ),
    filterMapper: ({ filterValue }) => ["campaignType", filterValue.value[0]],
    header: () => {
      return (
        <div className="flex items-center">
          <Network1Icon className="size-3 mr-1 shrink-0" />
          Distribution
        </div>
      );
    },
    cell: ({ getValue }) => {
      const campaignType = getValue();
      const type = (
        {
          first_come: "🏁 FCFS",
          raffle: "🎰 Raffle",
          custom: "⚙️ Custom rewards",
          targeted: "🎯 Targeted",
        } as Record<string, string | undefined>
      )[campaignType];

      return <span>{type}</span>;
    },
  }),

  columnBuilder.accessorFn((row) => row.participants, {
    id: "participants",
    label: "Participants",
    sortKey: {
      asc: "participants_asc",
      desc: "participants_desc",
    },
    filterNode: (props) => <NumberFilter {...props} />,
    header: () => {
      return (
        <div className="flex items-center">
          <UsersRoundIcon className="size-3 mr-1 shrink-0" />
          Participants
        </div>
      );
    },
    cell: (props) => formatCompactNumber(props.getValue()),
  }),

  columnBuilder.accessorFn((row) => row.completed / row.total, {
    id: "winners",
    label: "Winners",
    filterNode: (props) => <NumberFilter {...props} />,
    header: () => {
      return (
        <div className="flex items-center">
          <RewardMedalIcon className="size-3 mr-1 shrink-0" />
          Winners
        </div>
      );
    },
    cell: (props) => {
      const { completed, total } = props.row.original;

      return (
        <span>
          {formatCompactNumber(completed)}
          &nbsp;/&nbsp;
          {formatCompactNumber(total)}
        </span>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.reward, {
    id: "reward",
    label: "Reward",
    sortKey: {
      asc: "reward_asc",
      desc: "reward_desc",
    },
    filterNode: (props) => <NumberFilter {...props} />,
    header: () => {
      return (
        <div className="flex items-center">
          <TrophyIcon className="size-3 mr-1 shrink-0" />
          Reward
        </div>
      );
    },
    cell: (props) => {
      const reward = props.getValue();

      return (
        <span className="flex items-center gap-1">
          <Image width={16} height={16} src="/usd_base.svg" alt="USDC logo" />
          {reward} USDC
        </span>
      );
    },
  }),

  columnBuilder.accessorFn((row) => row.status, {
    id: "status",
    label: "Status",
    filterNode: (props) => (
      <Faceted.Content
        items={[
          {
            id: "all",
            label: "All",
            type: "clear",
          },
          {
            label: "Open",
            value: "active",
          },
          {
            label: "Completed",
            value: "completed",
          },
          {
            label: "Cancelled",
            value: "cancelled",
          },
        ]}

        {...props}
      />
    ),
    header: () => {
      return (
        <div className="flex items-center">
          <Loader4Icon className="size-3 mr-1 shrink-0" />
          Status
        </div>
      );
    },
    cell: ({ getValue }) => {
      const status = getValue();

      return (
        <div
          className={cn(
            "flex items-center gap-1 pl-1 pr-2 h-[18px] rounded-full text-white capitalize",
            status === "active"
              ? "bg-green"
              : status === "cancelled"
                ? "bg-red"
                : "bg-gray-500",
          )}
        >
          <svg
            viewBox="0 0 12 12"
            xmlns="http://www.w3.org/2000/svg"
            className="size-3 fill-none"
          >
            <path
              d="M6 1.125C5.03582 1.125 4.09329 1.41091 3.2916 1.94659C2.48991 2.48226 1.86507 3.24363 1.49609 4.13442C1.12711 5.02521 1.03057 6.00541 1.21867 6.95107C1.40678 7.89672 1.87108 8.76536 2.55286 9.44715C3.23464 10.1289 4.10328 10.5932 5.04894 10.7813C5.99459 10.9694 6.97479 10.8729 7.86558 10.5039C8.75637 10.1349 9.51774 9.51009 10.0534 8.7084C10.5891 7.90671 10.875 6.96418 10.875 6C10.8736 4.70749 10.3596 3.46831 9.44564 2.55436C8.5317 1.64042 7.29251 1.12636 6 1.125ZM6 10.125C5.18415 10.125 4.38663 9.88307 3.70827 9.42981C3.02992 8.97655 2.50121 8.33231 2.189 7.57857C1.87679 6.82482 1.7951 5.99542 1.95426 5.19525C2.11343 4.39508 2.5063 3.66008 3.08319 3.08318C3.66008 2.50629 4.39508 2.11342 5.19525 1.95426C5.99543 1.7951 6.82483 1.87679 7.57857 2.189C8.33232 2.50121 8.97655 3.02992 9.42981 3.70827C9.88308 4.38663 10.125 5.18415 10.125 6C10.1238 7.09364 9.68877 8.14213 8.91545 8.91545C8.14213 9.68876 7.09364 10.1238 6 10.125ZM8.625 6C8.625 6.51918 8.47105 7.02669 8.18261 7.45837C7.89417 7.89005 7.4842 8.2265 7.00455 8.42518C6.52489 8.62386 5.99709 8.67585 5.48789 8.57456C4.97869 8.47328 4.51096 8.22327 4.14385 7.85616C3.77673 7.48904 3.52673 7.02131 3.42544 6.51211C3.32415 6.00291 3.37614 5.47511 3.57482 4.99546C3.7735 4.5158 4.10995 4.10583 4.54163 3.81739C4.97331 3.52895 5.48083 3.375 6 3.375C6.69597 3.37574 7.36321 3.65255 7.85534 4.14467C8.34746 4.63679 8.62426 5.30404 8.625 6Z"
              fill="white"
            />
          </svg>

          {status}
        </div>
      );
    },
  }),
]);

function FollowersCampaignsList() {
  const handle = useSearchParams().get("handle");
  const { user } = useUser();
  const [sort, setSort] = useState<Ttable.SortingState>([]);
  const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

  const campaignsQuery = useFollowersCampaignsQuery({
    creatorHandle: handle ?? user?.x_handle ?? "",
    sortBy: mappedSortingState(sort),
    ...mappedFilterState(filter),
  });

  const loadMoreRef = useRef<HTMLLIElement>(null);
  const campaignsQueryData: TFollowerCampaign[] = useMemo(() => {
    const data = campaignsQuery.data;
    if (!data) return [];
    return data.pages.flatMap((page) => page.campaigns);
  }, [campaignsQuery.data]);

  const table = useReactTable({
    columns: followerCampaignColumns,
    data: campaignsQueryData,
    manualSorting: true,
    manualFiltering: true,
    state: {
      sorting: sort,
      columnFilters: filter,
    },
    onSortingChange: setSort,
    onColumnFiltersChange: setFilter,
  });

  useObserver(loadMoreRef, () => campaignsQuery.fetchNextPage());

  // Handle loading state
  if (!user?.x_handle) {
    return (
      <div className="h-[470px] flex items-center justify-center text-xs text-tertiary-text">
        Please log in to view campaigns.
      </div>
    );
  }

  const isInitialLoading = campaignsQuery.isLoading && !campaignsQuery.data;
  const isEmpty = campaignsQueryData.length === 0;

  return (
    <>
      <div className="flex items-center mb-2 px-2 gap-x-2">
        {(true as boolean as boolean) && <GlobalFiltersPopover table={table} />}
        <AppliedFilterRow table={table} />
        <Table.ViewButton table={table} />
      </div>

      <Table.Container
        className="h-[470px]"
        defaultColumnTemplate="100px 200px 1fr 1fr 1fr 1fr 1fr"
        table={table}
        isLoading={isInitialLoading}
        error={campaignsQuery.error ? "Error loading campaigns." : undefined}
        hasMore={!isInitialLoading && Boolean(campaignsQuery.hasNextPage)}
        loadMoreRef={loadMoreRef}
      >
        {!isInitialLoading && isEmpty ? (
          <li className="col-span-full pt-8 pb-12 flex items-center justify-center text-xs text-tertiary-text">
            Nothing here yet
          </li>
        ) : null}
      </Table.Container>
    </>
  );
}

function FollowersCampaigns() {
  return <FollowersCampaignsList />;
}

export {
  followerCampaignColumns as followerCampaignTableCfg, FollowersCampaigns
};

