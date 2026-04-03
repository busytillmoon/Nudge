"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type * as Ttable from "@tanstack/react-table";
import { useUser } from "@/lib/auth/context/user-context";
import { ArrowUpRight, PlusIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import {
  COMMON_FOLLOWERS_SORT_OPTIONS,
  FANS_SORT_OPTIONS,
  PRE_TGE_SORT_OPTIONS,
  applySortOption,
  getCurrentSortValue,
  type SortOption,
} from "@/components/account-table";
import CompetitorsPerformance from "@/features/competitors/components/CompetitorsPerformance";
import CommonAudience from "@/features/competitors/components/CommonAudience";
import CommonFans from "@/features/competitors/components/CommonFans";
import PreTGETable from "@/features/competitors/components/PreTGETable";
import CommonFollowersFilterPills from "@/features/competitors/components/CommonFollowersFilterPills";
import TitleCompetitorAvatars from "@/features/competitors/components/TitleCompetitorAvatars";
import { countActiveCommonFollowersFilters } from "@/features/competitors/common-followers-filters";
import CompetitorsResultsShell from "@/features/competitors/components/CompetitorsResultsShell";
import { AddCompetitorDialog } from "@/features/competitors/components/AddCompetitorDialog";
import { SaveAsAudienceDropdown } from "@/features/common-followers/components/SaveAsAudienceDropdown";
import {
  useAuthorDetails,
  useCompetitors,
  useCommonFollowersV2,
  useFans,
  usePreTGEKOLs,
  useWatchlist,
  type AuthorDetailsResponse,
  type CommonFollowersFilters,
  type CommonFollowersResponse,
  type FansResponse,
} from "@/features/competitors/api";
import type {
  CommonFollower,
  Competitor,
  Fan,
  PreTGEAccount,
} from "@/features/competitors/types";
import { getNonSelfHandles } from "@/features/competitors/utils";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { buildCompetitiveGapSnapshot } from "@/features/profile-reports/demo-state";
import {
  Select,
  SelectChevronDown,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type AnalyticsTab = "common_followers" | "common_mentions" | "common_kols";

const ANALYTICS_TAB_ORDER: AnalyticsTab[] = [
  "common_followers",
  "common_mentions",
  "common_kols",
];

const ANALYTICS_TAB_SELECT_CONTENT_CLASS =
  "rounded-xl border-subtle-border bg-primary-card text-primary-text shadow-[var(--shadow-md)]";
const ANALYTICS_TAB_TITLE_LABELS: Record<AnalyticsTab, string> = {
  common_followers: "following",
  common_mentions: "mentioning",
  common_kols: "engaging with",
};
const ANALYTICS_TAB_TITLE_TRIGGER_CLASS =
  "inline-flex h-auto min-h-0 w-auto shrink-0 items-baseline justify-start gap-1 border-0 border-b border-dotted border-current rounded-none bg-transparent px-0 py-0 pb-[2px] text-[17px] font-heading font-medium leading-[1.08] tracking-[-0.01em] text-red shadow-none focus:ring-0 focus:ring-offset-0 [&>span]:inline-flex [&>span]:max-w-none [&>span]:items-baseline [&>span]:overflow-visible [&>span]:text-clip [&>span]:leading-[1.08] [&>span]:whitespace-nowrap [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0 [&>svg]:text-tertiary-text";
const ANALYTICS_TAB_MENU_LABELS: Record<AnalyticsTab, string> = {
  common_followers: "Following",
  common_mentions: "Mentioning",
  common_kols: "Engaging with",
};

function getCompetitorSummaryLabel(count: number) {
  return `competitor ${count === 1 ? "account" : "accounts"}`;
}

function isAnalyticsTab(value: string | null): value is AnalyticsTab {
  return (
    value === "common_followers" ||
    value === "common_mentions" ||
    value === "common_kols"
  );
}

function formatMetric(value: number | null | undefined) {
  const safeValue = value ?? 0;
  return new Intl.NumberFormat("en-US", {
    notation: safeValue >= 1000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(safeValue);
}

export default function CompetitorsPerformancePage() {
  const searchParams = useSearchParams();
  const { data: competitorsData } = useCompetitors();
  const watchlistShortId = competitorsData?.short_id || null;
  const { user } = useUser();

  const initialTabParam = searchParams.get("tab");
  const initialTab: AnalyticsTab = isAnalyticsTab(initialTabParam)
    ? initialTabParam
    : "common_followers";
  const [activeTab, setActiveTab] = useState<AnalyticsTab>(initialTab);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [competitorsTable, setCompetitorsTable] =
    useState<Ttable.Table<Competitor> | null>(null);
  const [insightsTable, setInsightsTable] =
    useState<Ttable.Table<unknown> | null>(null);
  const [commonFollowerFilters, setCommonFollowerFilters] =
    useState<CommonFollowersFilters>({});
  const [mentionsSearchTerm, setMentionsSearchTerm] = useState("");
  const [kolsSearchTerm, setKolsSearchTerm] = useState("");

  useEffect(() => {
    if (isAnalyticsTab(initialTabParam)) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);

  useEffect(() => {
    setInsightsTable(null);
  }, [activeTab]);

  const { data: watchlistData } = useWatchlist(watchlistShortId || undefined);
  const watchlistHandles = useMemo(
    () =>
      watchlistData?.items?.map((item: { author_handle: string }) => item.author_handle) ||
      [],
    [watchlistData?.items]
  );
  const competitorHandles = useMemo(
    () => getNonSelfHandles(watchlistHandles, user?.x_handle),
    [watchlistHandles, user?.x_handle]
  );
  const hasCompetitors = competitorHandles.length > 0;
  const competitorCount = competitorHandles.length;

  const authorDetailsQuery = useAuthorDetails(
    watchlistShortId ? watchlistHandles : [],
    "followers_count_desc"
  );

  const competitorImageMap = useMemo(() => {
    const map = new Map<string, string>();
    if (authorDetailsQuery.data && "pages" in authorDetailsQuery.data) {
      const pages = (authorDetailsQuery.data as { pages: AuthorDetailsResponse[] }).pages ?? [];
      pages
        .flatMap((page) => page.result || [])
        .forEach((author: { author_handle?: string; profile_image_url?: string }) => {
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
      const pages = (authorDetailsQuery.data as { pages: AuthorDetailsResponse[] }).pages ?? [];
      pages.flatMap((page) => page.result || []).forEach((author) => {
        if (author.author_handle && author.name) {
          map.set(author.author_handle.toLowerCase(), author.name);
        }
      });
    }
    return map;
  }, [authorDetailsQuery.data]);

  const filteredFollowersQuery = useCommonFollowersV2(
    watchlistShortId || undefined,
    "watchlist_authors_followed_count_desc",
    commonFollowerFilters
  );
  const totalFollowersQuery = useCommonFollowersV2(
    watchlistShortId || undefined,
    "watchlist_authors_followed_count_desc"
  );
  const fansQuery = useFans(watchlistShortId || undefined, "7d");
  const preTGEQuery = usePreTGEKOLs(
    watchlistShortId || undefined,
    "projects_mentioned_count_desc"
  );

  const filteredAudience = useMemo(() => {
    if (filteredFollowersQuery.data && "pages" in filteredFollowersQuery.data) {
      const firstPage = (filteredFollowersQuery.data as { pages: CommonFollowersResponse[] })
        .pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [filteredFollowersQuery.data]);

  const totalAudience = useMemo(() => {
    if (totalFollowersQuery.data && "pages" in totalFollowersQuery.data) {
      const firstPage = (totalFollowersQuery.data as { pages: CommonFollowersResponse[] })
        .pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [totalFollowersQuery.data]);

  const totalFans = useMemo(() => {
    if (fansQuery.data && "pages" in fansQuery.data) {
      const pages = (fansQuery.data as { pages: FansResponse[] }).pages ?? [];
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

  const totalKOLs = useMemo(() => {
    if (preTGEQuery.data && "pages" in preTGEQuery.data) {
      const pages = (
        preTGEQuery.data as {
          pages: Array<{ watchlist_info?: { total_kols?: number }; result?: unknown[] }>;
        }
      ).pages ?? [];
      const summaryTotal = pages
        .map((page) => page?.watchlist_info?.total_kols)
        .find((count): count is number => typeof count === "number" && count > 0);
      if (typeof summaryTotal === "number") return summaryTotal;
      const loadedCount = pages.reduce(
        (total, page) => total + (Array.isArray(page?.result) ? page.result.length : 0),
        0
      );
      return loadedCount > 0 ? loadedCount : 0;
    }
    return null;
  }, [preTGEQuery.data]);

  const competitiveGapSnapshot = useMemo(
    () =>
      buildCompetitiveGapSnapshot({
        competitorCount,
        totalAudience,
        totalFans,
        totalKOLs,
        hasCompetitors,
      }),
    [competitorCount, hasCompetitors, totalAudience, totalFans, totalKOLs]
  );

  const hasCommonFollowersPages = useMemo(() => {
    const hasFilteredPages =
      !!filteredFollowersQuery.data &&
      "pages" in filteredFollowersQuery.data &&
      Array.isArray(filteredFollowersQuery.data.pages) &&
      filteredFollowersQuery.data.pages.length > 0;
    const hasTotalPages =
      !!totalFollowersQuery.data &&
      "pages" in totalFollowersQuery.data &&
      Array.isArray(totalFollowersQuery.data.pages) &&
      totalFollowersQuery.data.pages.length > 0;
    return hasFilteredPages || hasTotalPages;
  }, [filteredFollowersQuery.data, totalFollowersQuery.data]);

  const hasCommonFollowers404 = useMemo(() => {
    const filtered404 =
      filteredFollowersQuery.error instanceof Error &&
      filteredFollowersQuery.error.message.toLowerCase().includes("404");
    const total404 =
      totalFollowersQuery.error instanceof Error &&
      totalFollowersQuery.error.message.toLowerCase().includes("404");
    return filtered404 || total404;
  }, [filteredFollowersQuery.error, totalFollowersQuery.error]);

  const isCommonFollowersInitializing =
    hasCompetitors && !hasCommonFollowersPages && hasCommonFollowers404;

  const isFilteredAudienceLoading =
    filteredFollowersQuery.isLoading ||
    (filteredFollowersQuery.isFetching && !filteredFollowersQuery.isFetchingNextPage) ||
    isCommonFollowersInitializing;
  const isTotalAudienceLoading =
    totalFollowersQuery.isLoading ||
    (totalFollowersQuery.isFetching && !totalFollowersQuery.isFetchingNextPage) ||
    isCommonFollowersInitializing;
  const isTotalFansLoading =
    fansQuery.isLoading || (fansQuery.isFetching && !fansQuery.isFetchingNextPage);
  const isTotalKOLsLoading =
    preTGEQuery.isLoading || (preTGEQuery.isFetching && !preTGEQuery.isFetchingNextPage);

  const activeFilterCount = useMemo(
    () => countActiveCommonFollowersFilters(commonFollowerFilters),
    [commonFollowerFilters]
  );
  const commonFollowersSearchTerm = commonFollowerFilters.handleSearchKey ?? "";
  const handleCommonFollowersSearchChange = useCallback((value: string) => {
    setCommonFollowerFilters((prev) => {
      const next = { ...prev };
      if (value.trim()) {
        next.handleSearchKey = value;
      } else {
        delete next.handleSearchKey;
      }
      return next;
    });
  }, []);

  const accountCount = useMemo(() => {
    switch (activeTab) {
      case "common_followers":
        return filteredAudience ?? totalAudience;
      case "common_mentions":
        return totalFans;
      case "common_kols":
        return totalKOLs;
      default:
        return null;
    }
  }, [activeTab, filteredAudience, totalAudience, totalFans, totalKOLs]);

  const accountCountLoading = useMemo(() => {
    switch (activeTab) {
      case "common_followers":
        return activeFilterCount > 0
          ? isFilteredAudienceLoading || isTotalAudienceLoading
          : isTotalAudienceLoading;
      case "common_mentions":
        return isTotalFansLoading;
      case "common_kols":
        return isTotalKOLsLoading;
      default:
        return false;
    }
  }, [
    activeTab,
    activeFilterCount,
    isFilteredAudienceLoading,
    isTotalAudienceLoading,
    isTotalFansLoading,
    isTotalKOLsLoading,
  ]);

  const activeSearchTerm =
    activeTab === "common_followers"
      ? commonFollowersSearchTerm
      : activeTab === "common_mentions"
        ? mentionsSearchTerm
        : kolsSearchTerm;
  const activeSortOptions = useMemo<SortOption[]>(
    () =>
      activeTab === "common_followers"
        ? (COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[])
        : activeTab === "common_mentions"
          ? (FANS_SORT_OPTIONS as SortOption[])
          : (PRE_TGE_SORT_OPTIONS as SortOption[]),
    [activeTab]
  );

  const setCompetitorTableInstance = useCallback(
    (table: Ttable.Table<Competitor> | null) => {
      setCompetitorsTable(table);
    },
    []
  );
  const setCommonFollowersTableInstance = useCallback(
    (table: Ttable.Table<CommonFollower> | null) => {
      setInsightsTable(table as unknown as Ttable.Table<unknown> | null);
    },
    []
  );
  const setCommonMentionsTableInstance = useCallback(
    (table: Ttable.Table<Fan> | null) => {
      setInsightsTable(table as unknown as Ttable.Table<unknown> | null);
    },
    []
  );
  const setSharedInfluencersTableInstance = useCallback(
    (table: Ttable.Table<PreTGEAccount> | null) => {
      setInsightsTable(table as unknown as Ttable.Table<unknown> | null);
    },
    []
  );

  return (
    <div className="min-h-screen-minus-header page-stack">
      <PageHeader
        title={
          <span className="flex items-center gap-2.5">
            <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
            Competitive Gaps
          </span>
        }
        description="Benchmark who your competitors are winning, where the whitespace is, and what to do next."
        action={<Badge variant="red">Flagship report</Badge>}
      />

      <section className="surface-card-strong relative overflow-hidden rounded-[30px] p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(circle at top right, rgba(255,97,86,0.12), transparent 32%), radial-gradient(circle at bottom left, rgba(11,101,194,0.09), transparent 30%)",
          }}
        />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="subtle">
              {hasCompetitors ? `${competitorCount} benchmark accounts live` : "Suggested benchmark set"}
            </Badge>
            <Badge variant="green">{competitiveGapSnapshot.whitespaceScore}/100 opportunity</Badge>
            <Badge variant={hasCompetitors ? "blue" : "yellow"}>
              {hasCompetitors ? "Live benchmark" : "Setup benchmark"}
            </Badge>
          </div>

          <div className="mt-8 flex flex-wrap items-end gap-3">
            <p className="text-6xl leading-none font-heading font-medium tracking-[-0.04em] text-primary-text sm:text-7xl">
              {competitiveGapSnapshot.whitespaceScore}
            </p>
            <p className="pb-2 text-base text-secondary-text">whitespace opportunity</p>
          </div>

          <div className="mt-6 max-w-3xl">
            <p className="text-base leading-7 text-primary-text">
              {competitiveGapSnapshot.summary}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_360px]">
        <div className="section-surface">
          <div className="section-heading">
            <h2 className="section-title">Benchmark summary</h2>
            <p className="section-subtitle">
              The audience and relationship gaps worth acting on first.
            </p>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {competitiveGapSnapshot.metrics.map((card) => (
              <article
                key={card.id}
                className="rounded-2xl border border-subtle-border bg-secondary-bg/80 p-4"
              >
                <p className="text-sm text-secondary-text">{card.label}</p>
                <p className="mt-3 text-3xl font-heading font-medium tracking-[-0.03em] text-primary-text">
                  {card.value}
                </p>
                <p className="mt-4 text-sm leading-6 text-tertiary-text">{card.helperText}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-subtle-border bg-secondary-bg/80 p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
              Top whitespace segments
            </p>

            <div className="mt-4 space-y-3">
              {competitiveGapSnapshot.segments.map((segment) => (
                <div key={segment.id} className="rounded-2xl border border-subtle-border bg-primary-card p-4">
                  <p className="text-sm font-medium text-primary-text">{segment.title}</p>
                  <p className="mt-2 text-sm leading-6 text-secondary-text">{segment.description}</p>
                  <p className="mt-3 text-sm font-medium text-primary-text">{segment.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="section-surface">
          <div className="section-heading">
            <h2 className="section-title">Recommended plays</h2>
            <p className="section-subtitle">
              Use the benchmark to route concrete actions, not passive comparison.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {competitiveGapSnapshot.actions.map((action) => (
              <div
                key={action.id}
                className="rounded-2xl border border-subtle-border bg-secondary-bg/80 p-4"
              >
                <p className="text-sm font-medium text-primary-text">{action.title}</p>
                <p className="mt-2 text-sm leading-6 text-secondary-text">{action.description}</p>
                <p className="mt-3 text-sm font-medium text-primary-text">{action.impactLabel}</p>
                <Link
                  href={action.ctaHref}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue"
                >
                  {action.ctaLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-subtle-border pt-6">
            <div className="section-heading">
              <h2 className="section-title">Agent activity</h2>
              <p className="section-subtitle">
                Recent benchmark work and why it matters.
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {competitiveGapSnapshot.activity.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-subtle-border bg-secondary-bg/80 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Badge variant={item.statusLabel === "Setup" ? "yellow" : "subtle"}>
                      {item.statusLabel}
                    </Badge>
                    <span className="text-xs text-tertiary-text">{item.timeLabel}</span>
                  </div>
                  <p className="mt-4 text-sm font-medium text-primary-text">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-secondary-text">{item.detail}</p>
                  <p className="mt-3 text-sm font-medium text-primary-text">{item.impact}</p>
                </article>
              ))}
            </div>
          </div>
        </aside>
      </section>

      {!watchlistShortId || !hasCompetitors ? (
        <section className="section-surface">
          <div className="max-w-2xl">
            <p className="text-lg font-heading font-medium text-primary-text">
              Add benchmark competitors to unlock the live gap view.
            </p>
            <p className="mt-3 text-sm leading-6 text-secondary-text">
              The setup flow turns this suggested benchmark into a live benchmark. Once
              competitor accounts are configured, the shared audience, active watchers,
              and KOL relationship tables below will become your proof layer.
            </p>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {competitiveGapSnapshot.setupSuggestions.map((suggestion) => (
              <article
                key={suggestion}
                className="rounded-2xl border border-subtle-border bg-secondary-bg/80 p-4"
              >
                <p className="text-sm leading-6 text-primary-text">{suggestion}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowAddDialog(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-red px-4 text-sm font-medium text-white transition-colors hover:bg-dark-red"
            >
              <PlusIcon className="size-4" />
              <span>Add competitor account</span>
            </button>
            <Link
              href="/saved-by-you"
              className="inline-flex h-10 items-center justify-center rounded-full border border-subtle-border bg-primary-card px-4 text-sm font-medium text-primary-text transition-colors hover:border-primary-border hover:bg-secondary-bg"
            >
              Open audience lists
            </Link>
          </div>
        </section>
      ) : null}

      {watchlistShortId && hasCompetitors ? (
        <>
          <CompetitorsResultsShell
        title={(
          <span className="inline-flex items-center gap-2">
            <PageHeaderIconChip iconSrc="/icons/binoculars-fill.svg" />
            <span>Competitive benchmark</span>
            <TitleCompetitorAvatars
              handles={competitorHandles}
              imageMap={competitorImageMap}
              labelMap={competitorNameMap}
            />
          </span>
        )}
        description="Track how benchmark competitors perform across audience size and engagement."
        table={competitorsTable}
        projectCount={competitorCount}
        accountCount={competitorCount}
        tableSummary={(
          <div
            className="inline-flex min-h-8 items-center text-[13px] font-normal"
            style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
          >
            <TableSummaryMetric
              value={competitorCount.toLocaleString()}
              label={getCompetitorSummaryLabel(competitorCount)}
            />
          </div>
        )}
        titleAction={(
          <button
            type="button"
            onClick={() => setShowAddDialog(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-red px-4 text-sm font-medium text-white hover:bg-dark-red"
          >
            <PlusIcon className="size-4" />
            <span>Add competitor account</span>
          </button>
        )}
      >
        <CompetitorsPerformance
          watchlistShortId={watchlistShortId}
          onTableInstance={setCompetitorTableInstance}
        />
          </CompetitorsResultsShell>

          <CompetitorsResultsShell
        title={
          <span className="inline-flex flex-nowrap items-baseline gap-2 whitespace-nowrap text-[15px] font-heading font-medium leading-none tracking-[-0.01em] text-primary-text">
            <span>Accounts</span>
            <Select
              value={activeTab}
              onValueChange={(value) => {
                if (isAnalyticsTab(value)) {
                  setActiveTab(value);
                }
              }}
            >
              <SelectTrigger className={ANALYTICS_TAB_TITLE_TRIGGER_CLASS}>
                <SelectValue>{ANALYTICS_TAB_TITLE_LABELS[activeTab]}</SelectValue>
                <SelectChevronDown />
              </SelectTrigger>
              <SelectContent className={ANALYTICS_TAB_SELECT_CONTENT_CLASS}>
                {ANALYTICS_TAB_ORDER.map((tab) => (
                  <SelectItem key={tab} value={tab}>
                    {ANALYTICS_TAB_MENU_LABELS[tab]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span>your competitors</span>
          </span>
        }
        description=""
        reserveDescriptionSpace={false}
        table={insightsTable}
        projectCount={competitorCount}
        accountCount={accountCount}
        accountCountLoading={accountCountLoading}
        accountTotalCount={activeTab === "common_followers" ? totalAudience : null}
        showAccountFraction={activeTab === "common_followers" && activeFilterCount > 0}
        activeFilterCount={activeTab === "common_followers" ? activeFilterCount : undefined}
        searchTerm={activeSearchTerm}
        onSearchChange={
          activeTab === "common_followers"
            ? handleCommonFollowersSearchChange
            : activeTab === "common_mentions"
              ? setMentionsSearchTerm
              : setKolsSearchTerm
        }
        sortOptions={activeSortOptions}
        currentSort={getCurrentSortValue(insightsTable, activeSortOptions)}
        onSortChange={(value) => applySortOption(insightsTable, value, activeSortOptions)}
        tableSummary={
          accountCountLoading ? (
            <div className="inline-flex min-h-8 items-center gap-2 text-[13px] font-normal text-secondary-text">
              <span className="animate-spin rounded-full h-3.5 w-3.5 border border-tertiary-text border-t-transparent" />
              <span>Loading shared audience...</span>
            </div>
          ) : (
            <div
              className="inline-flex min-h-8 items-center gap-3 text-[13px] font-normal"
              style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
            >
              <TableSummaryMetric
                value={
                  activeTab === "common_followers" &&
                  activeFilterCount > 0 &&
                  totalAudience != null &&
                  accountCount != null
                    ? `${accountCount.toLocaleString()}/${totalAudience.toLocaleString()}`
                    : (accountCount ?? 0).toLocaleString()
                }
                label="accounts"
              />
              <span className="text-tertiary-text">&bull;</span>
              <TableSummaryMetric
                value={competitorCount.toLocaleString()}
                label={getCompetitorSummaryLabel(competitorCount)}
              />
              {activeTab === "common_followers" && activeFilterCount > 0 ? (
                <>
                  <span className="text-tertiary-text">&bull;</span>
                  <TableSummaryMetric
                    value={activeFilterCount.toLocaleString()}
                    label={activeFilterCount === 1 ? "filter applied" : "filters applied"}
                  />
                </>
              ) : null}
            </div>
          )
        }
        filterRow={
          <>
            {activeTab === "common_followers" ? (
              <CommonFollowersFilterPills
                filters={commonFollowerFilters}
                onFiltersChange={setCommonFollowerFilters}
                watchlistShortId={watchlistShortId ?? undefined}
              />
            ) : (
              <button
                type="button"
                disabled
                className="table-chip inline-flex h-8 cursor-not-allowed items-center rounded-full border border-dashed border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3 text-[13px] font-body font-medium text-tertiary-text shadow-[var(--table-chip-shadow)] opacity-60"
              >
                Add Filter
              </button>
            )}
          </>
        }
        rightActions={
          activeTab === "common_followers" ? (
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
          ) : null
        }
      >
        {activeTab === "common_followers" && (
          <CommonAudience
            watchlistShortId={watchlistShortId}
            competitorImageMap={competitorImageMap}
            viewerHandle={user?.x_handle || undefined}
            filters={commonFollowerFilters}
            onFiltersChange={setCommonFollowerFilters}
            onTableInstance={setCommonFollowersTableInstance}
            treatNotFoundAsProcessing
          />
        )}
        {activeTab === "common_mentions" && (
          <CommonFans
            watchlistShortId={watchlistShortId}
            competitorImageMap={competitorImageMap}
            searchTerm={mentionsSearchTerm}
            onTableInstance={setCommonMentionsTableInstance}
          />
        )}
        {activeTab === "common_kols" && (
          <PreTGETable
            watchlistShortId={watchlistShortId}
            searchTerm={kolsSearchTerm}
            onTableInstance={setSharedInfluencersTableInstance}
          />
        )}
          </CompetitorsResultsShell>
        </>
      ) : null}

      <AddCompetitorDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        watchlistShortId={watchlistShortId}
      />
    </div>
  );
}
