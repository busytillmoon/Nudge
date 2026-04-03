"use client";

import { useMemo, useState } from "react";
import type * as Ttable from "@tanstack/react-table";
import { useUser } from "@/lib/auth/context/user-context";
import Link from "next/link";
import { PageHeaderIconChip } from "@/components/ui/page-header";
import CommonFans from "@/features/competitors/components/CommonFans";
import CompetitorsResultsShell from "@/features/competitors/components/CompetitorsResultsShell";
import CompetitorsSaveListAction from "@/features/competitors/components/CompetitorsSaveListAction";
import CompetitorsSegmentTabs from "@/features/competitors/components/CompetitorsSegmentTabs";
import TitleCompetitorAvatars from "@/features/competitors/components/TitleCompetitorAvatars";
import {
  FANS_SORT_OPTIONS,
  applySortOption,
  getCurrentSortValue,
  type SortOption,
} from "@/components/account-table";
import { SubscriptionGatedPage } from "@/features/subscriptions/components/SubscriptionGatedPage";
import { MockCommonAudiencePage } from "@/features/subscriptions/components/MockCommonAudiencePage";
import {
  useAuthorDetails,
  useCommonFollowersV2,
  useCompetitors,
  useFans,
  useWatchlist,
  type AuthorDetailsResponse,
  type CommonFollowersResponse,
  type FansResponse,
} from "@/features/competitors/api";
import type { Fan } from "@/features/competitors/types";
import { getNonSelfHandles } from "@/features/competitors/utils";
import { PageHeader } from "@/components/ui/page-header";

export function CompetitorsAudienceClient() {
  return (
    <SubscriptionGatedPage mockContent={<MockCommonAudiencePage />}>
      <CompetitorsAudiencePageContent />
    </SubscriptionGatedPage>
  );
}

function CompetitorsAudiencePageContent() {
  type AuthorSummary = {
    author_handle?: string;
    profile_image_url?: string;
    name?: string;
  };

  const { data: competitorsData } = useCompetitors();
  const watchlistShortId = competitorsData?.short_id || null;
  const { user } = useUser();

  const { data: watchlistData } = useWatchlist(watchlistShortId || undefined);
  const watchlistHandles =
    watchlistData?.items?.map((item: { author_handle: string }) => item.author_handle) || [];
  const competitorHandles = useMemo(
    () => getNonSelfHandles(watchlistHandles, user?.x_handle),
    [watchlistHandles, user?.x_handle]
  );
  const hasCompetitors = competitorHandles.length > 0;
  const competitorCount = competitorHandles.length;

  const [currentTable, setCurrentTable] = useState<Ttable.Table<Fan> | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fansQuery = useFans(watchlistShortId || undefined, "7d");
  const commonFollowersQuery = useCommonFollowersV2(watchlistShortId || undefined);

  const totalFans = useMemo(() => {
    if (fansQuery.data && "pages" in fansQuery.data) {
      const infiniteData = fansQuery.data as { pages: FansResponse[] };
      const pages = infiniteData.pages ?? [];
      const summaryTotal = pages
        .map((page) => page?.watchlist_info?.total_fans)
        .find((count): count is number => typeof count === "number" && count > 0);
      if (typeof summaryTotal === "number") return summaryTotal;

      const loadedCount = pages.reduce(
        (total, page) => total + (Array.isArray(page?.result) ? page.result.length : 0),
        0
      );
      return loadedCount > 0 ? loadedCount : 0;
    }
    return null;
  }, [fansQuery.data]);

  const isTotalFansLoading =
    fansQuery.isLoading || (fansQuery.isFetching && !fansQuery.isFetchingNextPage);
  const totalCommonFollowers = useMemo(() => {
    if (commonFollowersQuery.data && "pages" in commonFollowersQuery.data) {
      const infiniteData = commonFollowersQuery.data as { pages: CommonFollowersResponse[] };
      const pages = infiniteData.pages ?? [];
      const summaryTotal = pages
        .map((page) => page?.watchlist_info?.total_followers)
        .find((count): count is number => typeof count === "number" && count > 0);
      if (typeof summaryTotal === "number") return summaryTotal;

      const loadedCount = pages.reduce(
        (total, page) => total + (Array.isArray(page?.result) ? page.result.length : 0),
        0
      );
      return loadedCount > 0 ? loadedCount : 0;
    }
    return null;
  }, [commonFollowersQuery.data]);

  const isCommonFollowersLoading =
    commonFollowersQuery.isLoading ||
    (commonFollowersQuery.isFetching && !commonFollowersQuery.isFetchingNextPage);

  const authorDetailsQuery = useAuthorDetails(watchlistHandles, "followers_count_desc");

  const competitorImageMap = useMemo(() => {
    const map = new Map<string, string>();
    if (authorDetailsQuery.data && "pages" in authorDetailsQuery.data) {
      const infiniteData = authorDetailsQuery.data as {
        pages: AuthorDetailsResponse[];
      };
      const allAuthors = infiniteData.pages.flatMap(
        (page: AuthorDetailsResponse) => page.result || []
      );
      allAuthors.forEach((author: AuthorSummary) => {
        if (author.author_handle && author.profile_image_url) {
          map.set(author.author_handle.toLowerCase(), author.profile_image_url);
        }
      });
    }
    return map;
  }, [authorDetailsQuery.data]);

  const competitorNameMap = useMemo(() => {
    const map = new Map<string, string>();
    if (authorDetailsQuery.data && "pages" in authorDetailsQuery.data) {
      const infiniteData = authorDetailsQuery.data as {
        pages: AuthorDetailsResponse[];
      };
      const allAuthors = infiniteData.pages.flatMap(
        (page: AuthorDetailsResponse) => page.result || []
      );
      allAuthors.forEach((author: AuthorSummary) => {
        if (author.author_handle && author.name) {
          map.set(author.author_handle.toLowerCase(), author.name);
        }
      });
    }
    return map;
  }, [authorDetailsQuery.data]);

  const titleWithCompetitorDps = (
    <span className="inline-flex items-center gap-2">
      <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
      <span>Common audience of your competitors</span>
      <TitleCompetitorAvatars
        handles={competitorHandles}
        imageMap={competitorImageMap}
        labelMap={competitorNameMap}
      />
    </span>
  );

  if (!watchlistShortId || !hasCompetitors) {
    return (
      <div className="min-h-screen-minus-header page-stack">
        <section className="section-surface">
          <PageHeader
            title={
              <span className="flex items-center gap-2.5">
                <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
                Competitors&apos; Common Audience
              </span>
            }
            description="Add competitors to analyze audience overlap and identify high-value shared followers."
            className="mb-4"
          />
          <div className="mt-4">
            <Link
              href="/competitors/performance"
              className="inline-flex h-9 items-center rounded-full bg-red px-4 text-sm font-medium text-white hover:bg-dark-red"
            >
              Add competitors
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex h-app-page min-h-0 flex-col">
      <CompetitorsResultsShell
        fill
        title={titleWithCompetitorDps}
        description="Discover overlap in fans across your competitor set."
        table={currentTable}
        projectCount={competitorCount}
        accountCount={totalFans}
        accountCountLoading={isTotalFansLoading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        sortOptions={FANS_SORT_OPTIONS as SortOption[]}
        currentSort={getCurrentSortValue(currentTable, FANS_SORT_OPTIONS as SortOption[])}
        onSortChange={(value) =>
          applySortOption(currentTable, value, FANS_SORT_OPTIONS as SortOption[])
        }
        leftActions={(
          <CompetitorsSegmentTabs
            active="mutual_followers"
            competitorsCount={competitorCount}
            mutualFollowersCount={totalFans}
            mutualFollowersLoading={isTotalFansLoading}
            commonFollowersCount={totalCommonFollowers}
            commonFollowersLoading={isCommonFollowersLoading}
          />
        )}
        rightActions={(
          <CompetitorsSaveListAction
            watchlistShortId={watchlistShortId}
            source="common_fans"
          />
        )}
      >
        <CommonFans
          watchlistShortId={watchlistShortId}
          competitorImageMap={competitorImageMap}
          searchTerm={searchTerm}
          onTableInstance={setCurrentTable}
        />
      </CompetitorsResultsShell>
    </div>
  );
}
