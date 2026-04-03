"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "@/components/icons";
import Link from "next/link";
import { useDirectoryProfilesByHandles } from "@/features/directory/api";
import { transformDirectoryProfiles } from "@/features/directory/dto";
import { useCreatorsInfiniteQuery } from "../api";
import { useUser } from "@/lib/auth/context/user-context";
import TelegramBotJoin from "@/components/TelegramBotJoin";
import AccountTableToolbar from "@/components/account-table/AccountTableToolbar";
import type { SortOption } from "@/components/account-table/types";
import { Button } from "@/components/ui/button";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import { normalizeXHandle } from "@/lib/x-handle";
import { AccountsTable } from "./AccountsTable";

const PAGE_SIZE = 10;
const CREATOR_SORT_OPTIONS: SortOption[] = [
  {
    value: "campaigns_desc",
    label: "Most campaigns",
    selectedLabel: "Most campaigns",
    columnId: "total_campaigns_participated",
    desc: true,
  },
  {
    value: "tasks_desc",
    label: "Most tasks",
    selectedLabel: "Most tasks",
    columnId: "total_tasks_finished",
    desc: true,
  },
  {
    value: "rewards_desc",
    label: "Most rewards",
    selectedLabel: "Most rewards",
    columnId: "total_rewards_won",
    desc: true,
  },
];

export function CreatorsClient() {
  const { user } = useUser();
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [sortValue, setSortValue] = useState(CREATOR_SORT_OPTIONS[0].value);

  const activeSortOption = useMemo(
    () =>
      CREATOR_SORT_OPTIONS.find((option) => option.value === sortValue) ??
      CREATOR_SORT_OPTIONS[0],
    [sortValue]
  );

  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const {
    data,
    isLoading: loading,
    fetchNextPage,
    hasNextPage,
  } = useCreatorsInfiniteQuery({
    searchParam: searchDebounced || null,
    limit: PAGE_SIZE,
    sortBy: activeSortOption.columnId,
    sortOrder: activeSortOption.desc ? "desc" : "asc",
  });

  const creators = useMemo(() => {
    const all = data?.pages.flatMap((p) => p.creators) ?? [];
    const seen = new Set<string>();
    return all.filter((c) => {
      const key = c.creator_x_handle.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data]);
  const creatorHandles = useMemo(
    () => creators.map((creator) => creator.creator_x_handle),
    [creators]
  );
  const creatorDirectoryProfilesQuery = useDirectoryProfilesByHandles(
    user ? creatorHandles : []
  );
  const creatorDirectoryMetricsByHandle = useMemo(() => {
    const profiles = creatorDirectoryProfilesQuery.data?.profiles;
    if (!profiles?.length) {
      return new Map<
        string,
        {
          authorId: number;
          followersCount: number;
          smartFollowersCount: number;
          smartFollowersPercent: number;
        }
      >();
    }

    return new Map(
      transformDirectoryProfiles(profiles).map((profile) => [
        normalizeXHandle(profile.handle).toLowerCase(),
        {
          authorId: profile.authorId,
          followersCount: profile.followers,
          smartFollowersCount: profile.smartFollowers,
          smartFollowersPercent: profile.smartFollowersPercent,
        },
      ])
    );
  }, [creatorDirectoryProfilesQuery.data?.profiles]);
  const creatorRows = useMemo(
    () =>
      creators.map((creator) => {
        const handleKey = normalizeXHandle(creator.creator_x_handle).toLowerCase();
        const directoryMetrics = creatorDirectoryMetricsByHandle.get(handleKey);

        return {
          handle: creator.creator_x_handle,
          title: creator.profile?.name ?? creator.creator_x_handle,
          profileImageUrl: creator.profile?.profile_image_url,
          authorId: directoryMetrics?.authorId ?? null,
          followersCount:
            directoryMetrics?.followersCount ?? creator.profile?.followers_count ?? null,
          smartFollowersCount: directoryMetrics?.smartFollowersCount ?? null,
          smartFollowersPercent: directoryMetrics?.smartFollowersPercent ?? null,
          totalCampaigns: creator.total_campaigns_participated,
          totalParticipants: creator.total_tasks_finished,
          totalRewardsUsd: creator.total_rewards_won,
          href: `/studio/creators/${encodeURIComponent(creator.creator_x_handle)}`,
        };
      }),
    [creatorDirectoryMetricsByHandle, creators]
  );
  const totalCount = data?.pages[0]?.total_count ?? creators.length;
  const toolbarSummary = useMemo(
    () => (
      <div className="inline-flex items-center gap-3 !text-[13px] !font-normal">
        <TableSummaryMetric
          value={totalCount.toLocaleString()}
          label={totalCount === 1 ? "account" : "accounts"}
        />
        <span className="text-tertiary-text">•</span>
        <TableSummaryMetric value="0" label="filters applied" />
      </div>
    ),
    [totalCount]
  );

  return (
    <PageViewport className="table-region-fill">
      <PageSection className="section-heading">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip iconSrc="/icons/person.2.fill.svg" />
              Participants
            </span>
          }
          description="Here are the participants from campaigns on Dopamyn."
          size="md"
          className="mb-0"
          action={
            <Button asChild variant="link">
              <Link href="/studio/creators">
                View all participants <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          }
        />
      </PageSection>

      {!user?.tg_username && (
        <PageSection>
          <TelegramBotJoin />
        </PageSection>
      )}

      <PageSection>
        <AccountTableToolbar
          tableSummary={toolbarSummary}
          searchTerm={search}
          onSearchChange={setSearch}
          sortOptions={CREATOR_SORT_OPTIONS}
          currentSort={sortValue}
          onSortChange={setSortValue}
          className="gap-6"
        />
      </PageSection>

      <PageBody className="-mt-1 gap-3">
        <PageTableArea>
          <AccountsTable
            rows={creatorRows}
            participantsLabel="Tasks Finished"
            isLoading={loading && creators.length === 0}
            hasNextPage={hasNextPage}
            fetchNextPage={() => {
              void fetchNextPage();
            }}
            emptyMessage="No participants found."
          />
        </PageTableArea>
      </PageBody>
    </PageViewport>
  );
}
