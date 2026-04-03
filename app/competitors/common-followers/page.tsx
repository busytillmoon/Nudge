"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type * as Ttable from "@tanstack/react-table";
import { useUser } from "@/lib/auth/context/user-context";
import Link from "next/link";
import { UsersIcon } from "@/components/icons";
import Dropdown from "@/components/dropdown-2";
import {
  COMMON_FOLLOWERS_SORT_OPTIONS,
  applySortOption,
  getCurrentSortValue,
  type SortOption,
} from "@/components/account-table";
import CommonAudience from "@/features/competitors/components/CommonAudience";
import CommonFollowersFilterPills from "@/features/competitors/components/CommonFollowersFilterPills";
import CompetitorsResultsShell from "@/features/competitors/components/CompetitorsResultsShell";
import TitleCompetitorAvatars from "@/features/competitors/components/TitleCompetitorAvatars";
import {
  countActiveCommonFollowersFilters,
  sanitizeCommonFollowersFilters,
} from "@/features/competitors/common-followers-filters";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { SaveAsAudienceDropdown } from "@/features/common-followers/components/SaveAsAudienceDropdown";
import { SubscriptionGatedPage } from "@/features/subscriptions/components/SubscriptionGatedPage";
import { MockCommonAudiencePage } from "@/features/subscriptions/components/MockCommonAudiencePage";
import {
  useAuthorDetails,
  useCommonFollowersFilterOptions,
  useCommonFollowersV2,
  useCompetitors,
  useWatchlist,
  type AuthorDetailsResponse,
  type CommonFollowersFilters,
  type CommonFollowersResponse,
} from "@/features/competitors/api";
import type { CommonFollower } from "@/features/competitors/types";
import { getNonSelfHandles, normalizeHandle } from "@/features/competitors/utils";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { normalizeXHandle } from "@/lib/x-handle";

export default function CompetitorsCommonFollowersPage() {
  return (
    <SubscriptionGatedPage mockContent={<MockCommonAudiencePage />}>
      <CompetitorsCommonFollowersPageContent />
    </SubscriptionGatedPage>
  );
}

function CompetitorsCommonFollowersPageContent() {
  const router = useRouter();
  type AuthorSummary = {
    author_handle?: string;
    profile_image_url?: string;
    name?: string;
  };

  const { data: competitorsData } = useCompetitors();
  const watchlistShortId = competitorsData?.short_id || null;
  const { user } = useUser();
  const viewerHandle = normalizeXHandle(user?.x_handle);
  const normalizedViewerHandle = normalizeHandle(viewerHandle);

  const { data: watchlistData } = useWatchlist(watchlistShortId || undefined);
  const watchlistHandles = useMemo(
    () =>
      watchlistData?.items?.map((item: { author_handle: string }) => item.author_handle) || [],
    [watchlistData?.items]
  );
  const competitorHandles = useMemo(
    () => getNonSelfHandles(watchlistHandles, normalizedViewerHandle),
    [watchlistHandles, normalizedViewerHandle]
  );
  const hasCompetitors = competitorHandles.length > 0;
  const competitorCount = competitorHandles.length;

  const [commonFollowerFilters, setCommonFollowerFilters] = useState<CommonFollowersFilters>({});
  const [currentTable, setCurrentTable] = useState<Ttable.Table<CommonFollower> | null>(null);

  const commonFollowersQuery = useCommonFollowersV2(
    watchlistShortId || undefined,
    "watchlist_authors_followed_count_desc",
    commonFollowerFilters
  );
  const totalFollowersQuery = useCommonFollowersV2(
    watchlistShortId || undefined,
    "watchlist_authors_followed_count_desc"
  );

  const filteredAudience = useMemo(() => {
    if (commonFollowersQuery.data && "pages" in commonFollowersQuery.data) {
      const firstPage = (commonFollowersQuery.data as { pages: CommonFollowersResponse[] }).pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [commonFollowersQuery.data]);

  const totalAudience = useMemo(() => {
    if (totalFollowersQuery.data && "pages" in totalFollowersQuery.data) {
      const firstPage = (totalFollowersQuery.data as { pages: CommonFollowersResponse[] }).pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [totalFollowersQuery.data]);

  const activeFilterCount = useMemo(
    () => countActiveCommonFollowersFilters(commonFollowerFilters),
    [commonFollowerFilters]
  );
  const hasCommonFollowersPages = useMemo(() => {
    const hasFilteredPages =
      !!commonFollowersQuery.data &&
      "pages" in commonFollowersQuery.data &&
      Array.isArray(commonFollowersQuery.data.pages) &&
      commonFollowersQuery.data.pages.length > 0;
    const hasTotalPages =
      !!totalFollowersQuery.data &&
      "pages" in totalFollowersQuery.data &&
      Array.isArray(totalFollowersQuery.data.pages) &&
      totalFollowersQuery.data.pages.length > 0;
    return hasFilteredPages || hasTotalPages;
  }, [commonFollowersQuery.data, totalFollowersQuery.data]);
  const hasCommonFollowers404 = useMemo(() => {
    const filtered404 =
      commonFollowersQuery.error instanceof Error &&
      commonFollowersQuery.error.message.toLowerCase().includes("404");
    const total404 =
      totalFollowersQuery.error instanceof Error &&
      totalFollowersQuery.error.message.toLowerCase().includes("404");
    return filtered404 || total404;
  }, [commonFollowersQuery.error, totalFollowersQuery.error]);
  const isCommonFollowersInitializing =
    hasCompetitors && !hasCommonFollowersPages && hasCommonFollowers404;
  const isFilteredAudienceLoading =
    commonFollowersQuery.isLoading ||
    (commonFollowersQuery.isFetching && !commonFollowersQuery.isFetchingNextPage) ||
    isCommonFollowersInitializing;
  const isTotalAudienceLoading =
    totalFollowersQuery.isLoading ||
    (totalFollowersQuery.isFetching && !totalFollowersQuery.isFetchingNextPage) ||
    isCommonFollowersInitializing;
  const isAudienceCountLoading =
    activeFilterCount > 0
      ? isFilteredAudienceLoading || isTotalAudienceLoading
      : isTotalAudienceLoading;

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

  // --- Filter options for Tags & Followed Authors dropdowns ---
  const filterOptionsQuery = useCommonFollowersFilterOptions(watchlistShortId || undefined);

  const tagOptions = useMemo(() => {
    const raw = (filterOptionsQuery.data as Record<string, unknown> | undefined)?.tags;
    const values = Array.isArray(raw) ? (raw as string[]).filter(Boolean).sort() : [];
    return values.map((v) => ({
      value: v,
      label: formatCommonFollowersFacetValue(v),
      selectedLabel: formatCommonFollowersFacetValue(v),
    }));
  }, [filterOptionsQuery.data]);

  const followedAuthorOptions = useMemo(() => {
    const raw = (filterOptionsQuery.data as Record<string, unknown> | undefined)?.watchlist_authors;
    const values = Array.isArray(raw) ? (raw as string[]).filter(Boolean).sort() : [];
    return values.map((value) => {
      const normalized = value.replace(/^@/, "");
      return {
        value: normalized,
        label: `@${normalized}`,
        selectedLabel: `@${normalized}`,
      };
    });
  }, [filterOptionsQuery.data]);

  const searchTerm = commonFollowerFilters.handleSearchKey ?? "";
  const handleSearchChange = useCallback((value: string) => {
    setCommonFollowerFilters((prev) => {
      const next = { ...prev };
      if (value.trim()) {
        next.handleSearchKey = value;
      } else {
        delete next.handleSearchKey;
      }
      return sanitizeCommonFollowersFilters(next);
    });
  }, []);

  const titleWithCompetitorDps = (
    <span className="inline-flex items-center gap-2">
      <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
      <span>Common followers of your competitors</span>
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
                Competitors&apos; Common Followers
              </span>
            }
            description="Add competitors to view Tinybird-backed common followers with filters."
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
        description="Discover overlap in followers across your competitor set."
        table={currentTable}
        projectCount={competitorCount}
        accountCount={filteredAudience ?? totalAudience}
        accountCountLoading={isAudienceCountLoading}
        accountTotalCount={totalAudience}
        showAccountFraction={activeFilterCount > 0}
        activeFilterCount={activeFilterCount}
        searchTerm={searchTerm}
        onSearchChange={handleSearchChange}
        sortOptions={COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[]}
        currentSort={getCurrentSortValue(currentTable, COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[])}
        onSortChange={(value) =>
          applySortOption(currentTable, value, COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[])
        }
        filterRow={(
          <>
            <div className="min-w-[220px] max-w-full flex-1 sm:w-auto sm:flex-none">
              <Dropdown
                value="common_followers"
                onValueChange={(value) => {
                  if (value === "competitors") router.push("/competitors/performance");
                }}
                options={[
                  { value: "competitors", label: `Competitors (${competitorCount})`, selectedLabel: "Competitors" },
                  { value: "common_followers", label: `Common Followers (${isTotalAudienceLoading ? "..." : (totalAudience ?? 0).toLocaleString()})`, selectedLabel: "Common Followers" },
                ]}
                placeholder="Common Followers"
                icon={UsersIcon}
                showChevron
                className="h-10 w-full rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-2.5 text-[13px] font-body font-medium text-secondary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] sm:w-[236px]"
              />
            </div>
            <CommonFollowersFilterPills
              filters={commonFollowerFilters}
              onFiltersChange={setCommonFollowerFilters}
              watchlistShortId={watchlistShortId ?? undefined}
              followedAuthorOptions={followedAuthorOptions}
              tagOptions={tagOptions}
            />
          </>
        )}
        rightActions={(
          <>
            <SaveAsAudienceDropdown
              watchlistName={watchlistData?.watchlist_name ?? "Competitors"}
              activeFilters={commonFollowerFilters}
              watchlistShortId={watchlistShortId}
              filteredCount={filteredAudience ?? totalAudience}
              dropdownAlign="center"
              trigger={
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
                aria-label="Save list"
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 bg-current"
                  style={{
                    maskImage: "url(/icons/square-and-arrow-down-fill.svg)",
                    WebkitMaskImage: "url(/icons/square-and-arrow-down-fill.svg)",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: "center",
                    WebkitMaskPosition: "center",
                    maskSize: "16px 16px",
                    WebkitMaskSize: "16px 16px",
                  }}
                />
              </button>
            }
            />
          </>
        )}
      >
        <CommonAudience
          watchlistShortId={watchlistShortId}
          competitorImageMap={competitorImageMap}
          viewerHandle={viewerHandle || undefined}
          filters={commonFollowerFilters}
          onFiltersChange={setCommonFollowerFilters}
          onTableInstance={setCurrentTable}
          treatNotFoundAsProcessing
        />
      </CompetitorsResultsShell>
    </div>
  );
}
