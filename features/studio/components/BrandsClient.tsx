"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "@/components/icons";
import Link from "next/link";
import { useDirectoryProfilesByHandles } from "@/features/directory/api";
import { transformDirectoryProfiles } from "@/features/directory/dto";
import { useBrandsInfiniteQuery } from "../api";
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
const BRAND_SORT_OPTIONS: SortOption[] = [
  {
    value: "campaigns_desc",
    label: "Most campaigns",
    selectedLabel: "Most campaigns",
    columnId: "total_campaigns",
    desc: true,
  },
  {
    value: "participants_desc",
    label: "Most participants",
    selectedLabel: "Most participants",
    columnId: "total_participants",
    desc: true,
  },
  {
    value: "rewards_desc",
    label: "Most rewards",
    selectedLabel: "Most rewards",
    columnId: "total_rewards_distributed_usd",
    desc: true,
  },
];

export function BrandsClient() {
  const { user } = useUser();
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [sortValue, setSortValue] = useState(BRAND_SORT_OPTIONS[0].value);

  const activeSortOption = useMemo(
    () =>
      BRAND_SORT_OPTIONS.find((option) => option.value === sortValue) ??
      BRAND_SORT_OPTIONS[0],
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
  } = useBrandsInfiniteQuery({
    searchParam: searchDebounced || null,
    limit: PAGE_SIZE,
    sortBy: activeSortOption.columnId,
    sortOrder: activeSortOption.desc ? "desc" : "asc",
  });

  const brands = useMemo(() => {
    const all = data?.pages.flatMap((p) => p.projects) ?? [];
    const seen = new Set<string>();
    return all.filter((p) => {
      const key = p.project_handle.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data]);
  const brandHandles = useMemo(
    () => brands.map((brand) => brand.project_handle),
    [brands]
  );
  const brandDirectoryProfilesQuery = useDirectoryProfilesByHandles(
    user ? brandHandles : []
  );
  const brandDirectoryMetricsByHandle = useMemo(() => {
    const profiles = brandDirectoryProfilesQuery.data?.profiles;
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
  }, [brandDirectoryProfilesQuery.data?.profiles]);
  const brandRows = useMemo(
    () =>
      brands.map((brand) => {
        const handleKey = normalizeXHandle(brand.project_handle).toLowerCase();
        const directoryMetrics = brandDirectoryMetricsByHandle.get(handleKey);

        return {
          handle: brand.project_handle,
          title: brand.profile?.name ?? brand.project_handle,
          profileImageUrl: brand.profile?.profile_image_url,
          authorId: directoryMetrics?.authorId ?? null,
          followersCount:
            directoryMetrics?.followersCount ?? brand.profile?.followers_count ?? null,
          smartFollowersCount: directoryMetrics?.smartFollowersCount ?? null,
          smartFollowersPercent: directoryMetrics?.smartFollowersPercent ?? null,
          totalCampaigns: brand.total_campaigns,
          totalParticipants: brand.total_participants,
          totalRewardsUsd: brand.total_rewards_distributed_usd,
          href: `/studio/brands/${encodeURIComponent(brand.project_handle)}`,
        };
      }),
    [brandDirectoryMetricsByHandle, brands]
  );
  const totalCount = data?.pages[0]?.total_count ?? brands.length;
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
              <PageHeaderIconChip iconSrc="/icons/building.2.fill.svg" />
              Campaign Hosts
            </span>
          }
          description="Here are the campaign hosts that have run campaigns with Dopamyn."
          size="md"
          className="mb-0"
          action={
            <Button asChild size="sm" className="rounded-full">
              <Link href="/studio/campaigns/create/new">
                Create Campaign <ArrowRight className="w-4 h-4" />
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
          sortOptions={BRAND_SORT_OPTIONS}
          currentSort={sortValue}
          onSortChange={setSortValue}
          className="gap-6"
        />
      </PageSection>

      <PageBody className="-mt-1 gap-3">
        <PageTableArea>
          <AccountsTable
            rows={brandRows}
            isLoading={loading && brands.length === 0}
            hasNextPage={hasNextPage}
            fetchNextPage={() => {
              void fetchNextPage();
            }}
            emptyMessage="No campaign hosts found."
          />
        </PageTableArea>
      </PageBody>
    </PageViewport>
  );
}
