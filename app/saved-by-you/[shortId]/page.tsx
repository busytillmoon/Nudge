"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useHeader } from "@/contexts/HeaderContext";
import type { BreadcrumbSegment } from "@/contexts/HeaderContext";
import {
  useAudience,
  useDeleteAudience,
  useAudienceMembersInfinite,
  getAudienceMembersLite,
  useUpdateAudienceName,
  syncAudienceCount,
} from "@/features/audiences/api";
import { Button } from "@/components/ui/button";
import {
  CampaignPreparingModal,
} from "@/features/audiences/components";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Trash2,
  Loader2,
  Play,
  SlidersHorizontalIcon,
} from "@/components/icons";
import type { AudienceFilterConfig } from "@/features/audiences/types";
import type { DirectoryFilterParams, DirectoryProfile } from "@/features/directory/types";
import type * as Ttable from "@tanstack/react-table";
import DirectoryTable from "@/features/directory/components/DirectoryTable";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { AppLoaderIcon } from "@/components/icons/app-loader-icon";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";
import {
  AccountTableToolbar,
  STANDARD_SORT_OPTIONS,
  COMMON_FOLLOWERS_SORT_OPTIONS,
  FANS_SORT_OPTIONS,
  applySortOption,
  getCurrentSortValue,
  type SortOption,
} from "@/components/account-table";
import CommonAudience from "@/features/competitors/components/CommonAudience";
import CommonFans from "@/features/competitors/components/CommonFans";
import {
  useAuthorDetails,
  useCommonFollowersFilterOptions,
  useCommonFollowersV2,
  useFans,
  useWatchlist,
  type AuthorDetailsResponse,
  type CommonFollowersFilters,
  type CommonFollowersResponse,
  type FansResponse,
} from "@/features/competitors/api";
import type { CommonFollower, Fan } from "@/features/competitors/types";
import CommonFollowersFilterPills from "@/features/competitors/components/CommonFollowersFilterPills";
import { countActiveCommonFollowersFilters } from "@/features/competitors/common-followers-filters";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { getTemplateById } from "@/lib/questTemplates";
import { createDraft } from "@/lib/draftManager";
import { GlobalVisiblePopover } from "@/features/table/visible";

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}

function toArray(value: unknown): string[] {
  return Array.isArray(value) ? (value as string[]) : [];
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function formatAudienceMetaDate(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day % 100 !== 11
      ? "st"
      : day % 10 === 2 && day % 100 !== 12
        ? "nd"
        : day % 10 === 3 && day % 100 !== 13
          ? "rd"
          : "th";
  const month = date.toLocaleDateString("en-GB", { month: "short" });
  const year = date.getFullYear();

  return `${day}${suffix} ${month}, ${year}`;
}

/** Map AudienceFilterConfig to DirectoryFilterParams for directory API */
function filterConfigToDirectoryParams(
  filterConfig: AudienceFilterConfig | null | undefined
): DirectoryFilterParams {
  if (!filterConfig) return {};
  return {
    profession: filterConfig.profession,
    tags: filterConfig.tags,
    handleSearchKey: filterConfig.handleSearchKey,
    megaEventId: filterConfig.megaEventId,
    eventId: filterConfig.eventId,
    entityType: filterConfig.entityType,
    asset_class: filterConfig.asset_class,
    followers_count_gte: filterConfig.followers_count_gte,
    followers_count_lte: filterConfig.followers_count_lte,
    smart_followers_count_gte: filterConfig.smart_followers_count_gte,
    smart_followers_count_lte: filterConfig.smart_followers_count_lte,
    quality_score_gte: filterConfig.quality_score_gte,
    quality_score_lte: filterConfig.quality_score_lte,
    average_views_7day_gte: filterConfig.average_views_7day_gte,
    average_views_7day_lte: filterConfig.average_views_7day_lte,
    average_views_30day_gte: filterConfig.average_views_30day_gte,
    average_views_30day_lte: filterConfig.average_views_30day_lte,
    total_tweets_30day_gte: filterConfig.total_tweets_30day_gte,
    total_tweets_30day_lte: filterConfig.total_tweets_30day_lte,
    total_engagements_30day_gte: filterConfig.total_engagements_30day_gte,
    total_engagements_30day_lte: filterConfig.total_engagements_30day_lte,
    followings_count_gte: filterConfig.followings_count_gte,
    followings_count_lte: filterConfig.followings_count_lte,
    influencers_count_gte: filterConfig.influencers_count_gte,
    influencers_count_lte: filterConfig.influencers_count_lte,
    venture_capitals_count_gte: filterConfig.venture_capitals_count_gte,
    venture_capitals_count_lte: filterConfig.venture_capitals_count_lte,
    projects_count_gte: filterConfig.projects_count_gte,
    projects_count_lte: filterConfig.projects_count_lte,
    tge_status: filterConfig.tge_status,
  };
}

/**
 * Unified table for both static and dynamic (directory-backed) audience lists.
 * Uses the /audiences/{shortId}/members endpoint which does a server-side JOIN,
 * returning paginated profiles directly — no N+1 handle fetching.
 */
function AudienceMembersTable({
  shortId,
  onTableInstance,
}: {
  shortId: string;
  onTableInstance?: (table: Ttable.Table<DirectoryProfile>) => void;
}) {
  const membersQuery = useAudienceMembersInfinite(shortId);

  return (
    <div className="flex flex-col h-full">
      <DirectoryTable
        activeTab="all"
        sourceQuery={membersQuery}
        onTableInstance={onTableInstance}
      />
    </div>
  );
}

/** Convert AudienceFilterConfig to CommonFollowersFilters (Tinybird format) */
function filterConfigToCommonFollowersFilters(
  filterConfig: AudienceFilterConfig | null | undefined
): CommonFollowersFilters {
  if (!filterConfig) return {};
  const rest = { ...(filterConfig as AudienceFilterConfig & { source?: string; watchlist_short_id?: string }) };
  delete rest.source;
  delete rest.watchlist_short_id;
  // Only pass defined, non-empty values
  return Object.fromEntries(
    Object.entries(rest).filter(([, v]) => v !== undefined && v !== "")
  ) as CommonFollowersFilters;
}

function cloneCommonFollowersFilters(
  filters: CommonFollowersFilters | null | undefined
): CommonFollowersFilters {
  if (!filters) return {};
  return Object.fromEntries(
    Object.entries(filters).map(([key, value]) => [
      key,
      Array.isArray(value) ? [...value] : value,
    ])
  ) as CommonFollowersFilters;
}

function normalizeCommonFollowersFilters(
  filters: CommonFollowersFilters | null | undefined
): CommonFollowersFilters {
  if (!filters) return {};

  const normalizedEntries: Array<[string, unknown]> = [];

  Object.entries(filters).forEach(([key, value]) => {
    if (value == null) return;

    if (Array.isArray(value)) {
      const normalizedArray = value
        .map((item) => (typeof item === "string" ? item.trim() : item))
        .filter(
          (item) => item != null && !(typeof item === "string" && item.length === 0)
        )
        .sort((a, b) =>
          String(a).localeCompare(String(b), undefined, { sensitivity: "base" })
        );

      if (normalizedArray.length > 0) {
        normalizedEntries.push([key, normalizedArray]);
      }
      return;
    }

    if (typeof value === "string") {
      const trimmedValue = value.trim();
      if (trimmedValue) {
        normalizedEntries.push([key, trimmedValue]);
      }
      return;
    }

    normalizedEntries.push([key, value]);
  });

  normalizedEntries.sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));

  return Object.fromEntries(normalizedEntries) as CommonFollowersFilters;
}

function serializeCommonFollowersFilters(
  filters: CommonFollowersFilters | null | undefined
): string {
  return JSON.stringify(normalizeCommonFollowersFilters(filters));
}

function buildPersistedFilterConfig(
  baseFilterConfig: AudienceFilterConfig | null | undefined,
  nextFilters: CommonFollowersFilters
): AudienceFilterConfig | null {
  const normalizedFilters = normalizeCommonFollowersFilters(nextFilters);
  const baseMeta = {
    source: baseFilterConfig?.source,
    watchlist_short_id: baseFilterConfig?.watchlist_short_id,
  };

  const nextFilterConfig = {
    ...(baseMeta.source ? { source: baseMeta.source } : {}),
    ...(baseMeta.watchlist_short_id
      ? { watchlist_short_id: baseMeta.watchlist_short_id }
      : {}),
    ...normalizedFilters,
  };

  return Object.keys(nextFilterConfig).length > 0
    ? (nextFilterConfig as AudienceFilterConfig)
    : null;
}

type CompetitorsDynamicSource = "common_followers" | "common_fans";
type PendingNavigationHandler = (() => void) | null;

function resolveCompetitorsDynamicSource(
  filterConfig: AudienceFilterConfig | null | undefined
): { source: CompetitorsDynamicSource | null; watchlistShortId?: string } {
  if (!filterConfig) return { source: null };

  const cfg = filterConfig as AudienceFilterConfig & {
    source?: string;
    watchlist_short_id?: string;
  };
  const source = cfg.source;

  if (source === "common_followers" && cfg.watchlist_short_id) {
    return { source: "common_followers", watchlistShortId: cfg.watchlist_short_id };
  }

  if (source === "common_fans" && cfg.watchlist_short_id) {
    return { source: "common_fans", watchlistShortId: cfg.watchlist_short_id };
  }

  // Legacy dynamic lists saved from competitors audience used tags + handleSearchKey.
  if (filterConfig.tags === "competitors_common_fans" && filterConfig.handleSearchKey) {
    return { source: "common_fans", watchlistShortId: filterConfig.handleSearchKey };
  }

  return { source: null };
}

/** Renders common-followers dynamic list using Tinybird backend */
function CommonFollowersDynamicTable({
  watchlistShortId,
  filters,
  competitorImageMap,
  onTableInstance,
  onTotalCountChange,
}: {
  watchlistShortId: string;
  filters: CommonFollowersFilters;
  competitorImageMap: Map<string, string>;
  onTableInstance?: (table: Ttable.Table<CommonFollower> | null) => void;
  onTotalCountChange?: (count: number) => void;
}) {
  if (!watchlistShortId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm text-secondary-text">Watchlist not found in filter config.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <CommonAudience
        watchlistShortId={watchlistShortId}
        competitorImageMap={competitorImageMap}
        filters={filters}
        onTableInstance={onTableInstance}
        onTotalCountChange={onTotalCountChange}
      />
    </div>
  );
}

function CommonFansDynamicTable({
  watchlistShortId,
  competitorImageMap,
  searchTerm,
  onTableInstance,
  onTotalCountChange,
}: {
  watchlistShortId: string;
  competitorImageMap: Map<string, string>;
  searchTerm?: string;
  onTableInstance?: (table: Ttable.Table<Fan> | null) => void;
  onTotalCountChange?: (count: number) => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <CommonFans
        watchlistShortId={watchlistShortId}
        competitorImageMap={competitorImageMap}
        searchTerm={searchTerm}
        onTableInstance={onTableInstance}
        onTotalCountChange={onTotalCountChange}
      />
    </div>
  );
}

function SavedFilterActions({
  isVisible,
  isSaving,
  onReset,
  onSave,
}: {
  isVisible: boolean;
  isSaving: boolean;
  onReset: () => void;
  onSave: () => void;
}) {
  if (!isVisible) return null;

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        className="table-chip h-8 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3 text-xs font-medium text-secondary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
        onClick={onReset}
        disabled={isSaving}
      >
        Reset
      </Button>
      <Button
        type="button"
        variant="primary"
        className="h-8 rounded-full px-3 text-xs font-semibold"
        onClick={onSave}
        disabled={isSaving}
      >
        {isSaving ? (
          <>
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving...
          </>
        ) : (
          "Save changes"
        )}
      </Button>
    </div>
  );
}

function InlineEditableAudienceTitle({
  title,
  isSaving,
  onSave,
}: {
  title: string;
  isSaving: boolean;
  onSave: (nextTitle: string) => Promise<boolean>;
}) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isEditing) {
      setDraftTitle(title);
    }
  }, [isEditing, title]);

  useEffect(() => {
    if (!isEditing) return;

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [isEditing]);

  const startEditing = useCallback(() => {
    if (isSaving) return;
    setDraftTitle(title);
    setIsEditing(true);
  }, [isSaving, title]);

  const cancelEditing = useCallback(() => {
    setDraftTitle(title);
    setIsEditing(false);
  }, [title]);

  const commitEditing = useCallback(async () => {
    if (isSubmittingRef.current) return;

    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle) {
      toast({
        title: "List name required",
        description: "Give the saved list a name before leaving edit mode.",
        variant: "destructive",
      });
      cancelEditing();
      return;
    }

    if (trimmedTitle === title.trim()) {
      setDraftTitle(title);
      setIsEditing(false);
      return;
    }

    isSubmittingRef.current = true;
    const didSave = await onSave(trimmedTitle);
    isSubmittingRef.current = false;

    if (didSave) {
      setIsEditing(false);
      return;
    }

    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  }, [cancelEditing, draftTitle, onSave, title, toast]);

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        value={draftTitle}
        onChange={(event) => setDraftTitle(event.target.value)}
        onBlur={() => {
          void commitEditing();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void commitEditing();
          }

          if (event.key === "Escape") {
            event.preventDefault();
            cancelEditing();
          }
        }}
        aria-label="Edit saved list title"
        disabled={isSaving}
        className="h-10 w-full min-w-0 max-w-[620px] rounded-[12px] border-[#2E8BFF] bg-primary-card px-2 py-1 text-2xl font-heading font-medium leading-8 tracking-[-0.01em] text-primary-text shadow-[0_0_0_1px_rgba(46,139,255,0.14)] focus-visible:ring-2 focus-visible:ring-[#2E8BFF]/25 focus-visible:ring-offset-0"
      />
    );
  }

  return (
    <button
      type="button"
      onDoubleClick={startEditing}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === "F2") {
          event.preventDefault();
          startEditing();
        }
      }}
      className="group -mx-2 min-w-0 max-w-full flex-1 rounded-[12px] px-2 py-1 text-left transition-colors hover:bg-secondary-card/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E8BFF]/25"
      aria-label="Saved list title. Double-click to rename."
      title="Double-click to rename"
    >
      <span className="flex min-w-0 items-center">
        <span className="block min-w-0 flex-1 truncate">
          <span className="decoration-dotted underline underline-offset-[0.2em] [text-decoration-color:transparent] [text-decoration-thickness:1px] transition-[text-decoration-color] duration-150 hover:[text-decoration-color:rgba(148,156,171,0.65)] group-focus-visible:[text-decoration-color:rgba(148,156,171,0.65)]">
            {title}
          </span>
        </span>
      </span>
    </button>
  );
}

export default function AudienceListDetailPage() {
  const params = useParams();
  const router = useRouter();
  const shortId = params.shortId as string;
  const { toast } = useToast();
  const [hasMounted, setHasMounted] = useState(false);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [isRunningCampaign, setIsRunningCampaign] = useState(false);
  const [isCampaignLoadLong, setIsCampaignLoadLong] = useState(false);
  const [isLeavingWithSave, setIsLeavingWithSave] = useState(false);
  const [competitorsSearchTerm, setCompetitorsSearchTerm] = useState("");
  const [commonFollowerFilters, setCommonFollowerFilters] = useState<CommonFollowersFilters>({});
  const [directoryDynamicFilters, setDirectoryDynamicFilters] = useState<CommonFollowersFilters>({});
  const [savedFilters, setSavedFilters] = useState<CommonFollowersFilters>({});
  const [dynamicListTotalCount, setDynamicListTotalCount] = useState<number | undefined>(undefined);
  const campaignLoadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const campaignAbortControllerRef = useRef<AbortController | null>(null);
  const [tableInstance, setTableInstance] = useState<Ttable.Table<unknown> | null>(null);
  const syncedFilterKeyRef = useRef<string | null>(null);
  const pendingNavigationRef = useRef<PendingNavigationHandler>(null);
  const bypassNavigationGuardRef = useRef(false);
  const pageUrlRef = useRef("");
  const hasUnsavedFilterChangesRef = useRef(false);
  const editableFiltersRef = useRef<CommonFollowersFilters>({});

  const { setBreadcrumbOverride } = useHeader();
  const { data: audienceData, isLoading: audienceLoading, error: audienceError } = useAudience({
    shortId: shortId ?? "",
  });
  const deleteAudience = useDeleteAudience();
  const updateAudience = useUpdateAudienceName();

  const audience = audienceData?.audience;
  const audienceName = audience?.audience_name ?? "List";
  const audienceType = audience?.type ?? "static";
  const competitorsSourceMeta = useMemo(
    () => resolveCompetitorsDynamicSource(audience?.filter_config),
    [audience?.filter_config]
  );
  const competitorsWatchlistShortId = competitorsSourceMeta.watchlistShortId;
  const isCompetitorsCommonFollowersList =
    audienceType === "dynamic" && competitorsSourceMeta.source === "common_followers";
  const isCompetitorsCommonFansList =
    audienceType === "dynamic" && competitorsSourceMeta.source === "common_fans";
  const shouldRenderCompetitorsShell =
    (isCompetitorsCommonFollowersList || isCompetitorsCommonFansList) &&
    Boolean(competitorsWatchlistShortId);

  const { data: watchlistData } = useWatchlist(competitorsWatchlistShortId);
  const competitorCount = watchlistData?.items?.length ?? 0;
  const authorHandles =
    watchlistData?.items?.map((item: { author_handle: string }) => item.author_handle) ?? [];
  const authorDetailsQuery = useAuthorDetails(authorHandles, "followers_count_desc");
  const competitorImageMap = useMemo(() => {
    const map = new Map<string, string>();
    if (authorDetailsQuery.data && "pages" in authorDetailsQuery.data) {
      const pages = (authorDetailsQuery.data as { pages: AuthorDetailsResponse[] }).pages;
      pages.flatMap((page) => page.result || []).forEach((author) => {
        if (author.author_handle && author.profile_image_url) {
          map.set(author.author_handle.toLowerCase(), author.profile_image_url);
        }
      });
    }
    return map;
  }, [authorDetailsQuery.data]);

  const initialCommonFollowersFilters = useMemo(
    () => cloneCommonFollowersFilters(filterConfigToCommonFollowersFilters(audience?.filter_config)),
    [audience?.filter_config]
  );
  const initialCommonFollowersFiltersKey = useMemo(
    () => serializeCommonFollowersFilters(initialCommonFollowersFilters),
    [initialCommonFollowersFilters]
  );
  useEffect(() => {
    const nextSyncKey = `${shortId}:${audienceType}:${initialCommonFollowersFiltersKey}`;
    if (syncedFilterKeyRef.current === nextSyncKey) return;
    syncedFilterKeyRef.current = nextSyncKey;

    const nextFilters = cloneCommonFollowersFilters(initialCommonFollowersFilters);
    setSavedFilters(nextFilters);
    setCommonFollowerFilters(cloneCommonFollowersFilters(nextFilters));
    setDirectoryDynamicFilters(cloneCommonFollowersFilters(nextFilters));
  }, [audienceType, initialCommonFollowersFilters, initialCommonFollowersFiltersKey, shortId]);
  useEffect(() => {
    if (audienceType !== "dynamic") return;
    setDynamicListTotalCount(audience?.items_count);
  }, [audience?.items_count, audienceType]);

  // Sync live count back to DB so the listing page stays fresh
  useEffect(() => {
    if (!shortId || audienceType !== "dynamic") return;
    if (dynamicListTotalCount == null || dynamicListTotalCount === audience?.items_count) return;
    syncAudienceCount(shortId, dynamicListTotalCount);
  }, [shortId, audienceType, dynamicListTotalCount, audience?.items_count]);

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
  const directorySearchTerm = directoryDynamicFilters.handleSearchKey ?? "";
  const handleDirectorySearchChange = useCallback((value: string) => {
    setDirectoryDynamicFilters((prev) => {
      const next = { ...prev };
      if (value.trim()) {
        next.handleSearchKey = value;
      } else {
        delete next.handleSearchKey;
      }
      return next;
    });
  }, []);

  const commonFollowersQuery = useCommonFollowersV2(
    isCompetitorsCommonFollowersList ? competitorsWatchlistShortId : undefined,
    "watchlist_authors_followed_count_desc",
    commonFollowerFilters
  );
  const totalCommonFollowersQuery = useCommonFollowersV2(
    isCompetitorsCommonFollowersList ? competitorsWatchlistShortId : undefined,
    "watchlist_authors_followed_count_desc"
  );
  const fansQuery = useFans(
    isCompetitorsCommonFansList ? competitorsWatchlistShortId : undefined,
    "7d"
  );
  const commonFollowersCount = useMemo(() => {
    if (commonFollowersQuery.data && "pages" in commonFollowersQuery.data) {
      const firstPage = (commonFollowersQuery.data as { pages: CommonFollowersResponse[] }).pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [commonFollowersQuery.data]);
  const totalCommonFollowersCount = useMemo(() => {
    if (totalCommonFollowersQuery.data && "pages" in totalCommonFollowersQuery.data) {
      const firstPage = (totalCommonFollowersQuery.data as { pages: CommonFollowersResponse[] }).pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [totalCommonFollowersQuery.data]);
  const fansCount = useMemo(() => {
    if (fansQuery.data && "pages" in fansQuery.data) {
      const firstPage = (fansQuery.data as { pages: FansResponse[] }).pages[0];
      return firstPage?.watchlist_info?.total_fans ?? null;
    }
    return null;
  }, [fansQuery.data]);
  const activeCommonFollowerFilterCount = useMemo(
    () => countActiveCommonFollowersFilters(commonFollowerFilters),
    [commonFollowerFilters]
  );
  const competitorsAccountCount = isCompetitorsCommonFollowersList ? commonFollowersCount : fansCount;
  const competitorsAccountCountLoading = isCompetitorsCommonFollowersList
    ? commonFollowersQuery.isLoading ||
      (commonFollowersQuery.isFetching && !commonFollowersQuery.isFetchingNextPage) ||
      (activeCommonFollowerFilterCount > 0 &&
        (totalCommonFollowersQuery.isLoading ||
          (totalCommonFollowersQuery.isFetching &&
            !totalCommonFollowersQuery.isFetchingNextPage)))
    : fansQuery.isLoading || (fansQuery.isFetching && !fansQuery.isFetchingNextPage);

  const commonFollowersFilterOptionsQuery = useCommonFollowersFilterOptions(
    isCompetitorsCommonFollowersList ? competitorsWatchlistShortId : undefined
  );
  const followedAuthorOptions = useMemo(() => {
    return uniqueSorted(toArray(commonFollowersFilterOptionsQuery.data?.watchlist_authors)).map(
      (value) => ({
        value: value.replace(/^@/, ""),
        label: `@${value.replace(/^@/, "")}`,
        selectedLabel: `@${value.replace(/^@/, "")}`,
      })
    );
  }, [commonFollowersFilterOptionsQuery.data?.watchlist_authors]);
  const tagOptions = useMemo(() => {
    return uniqueSorted(toArray(commonFollowersFilterOptionsQuery.data?.tags)).map((value) => ({
      value,
      label: formatCommonFollowersFacetValue(value),
      selectedLabel: formatCommonFollowersFacetValue(value),
    }));
  }, [commonFollowersFilterOptionsQuery.data?.tags]);

  const handleDirectoryTableInstance = (table: Ttable.Table<DirectoryProfile> | null) =>
    setTableInstance(table as Ttable.Table<unknown> | null);
  const handleCommonFollowersTableInstance = (table: Ttable.Table<CommonFollower> | null) =>
    setTableInstance(table as Ttable.Table<unknown> | null);
  const handleFansTableInstance = (table: Ttable.Table<Fan> | null) =>
    setTableInstance(table as Ttable.Table<unknown> | null);

  const directoryFilters = useMemo(
    () =>
      audienceType === "dynamic"
        ? (directoryDynamicFilters as DirectoryFilterParams)
        : filterConfigToDirectoryParams(audience?.filter_config),
    [audience?.filter_config, audienceType, directoryDynamicFilters]
  );

  useEffect(() => {
    if (audienceName) {
      const breadcrumbs: BreadcrumbSegment[] = [
        { label: "Saved by You", href: "/saved-by-you" },
        { label: audienceName, href: `/saved-by-you/${shortId}` },
      ];
      setBreadcrumbOverride(breadcrumbs);
      return () => setBreadcrumbOverride(null);
    }
  }, [audienceName, setBreadcrumbOverride, shortId]);

  useEffect(() => {
    return () => {
      if (campaignLoadTimerRef.current) {
        clearTimeout(campaignLoadTimerRef.current);
      }
      if (campaignAbortControllerRef.current) {
        campaignAbortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const dynamicListActiveFilterCount = useMemo(
    () => countActiveCommonFollowersFilters(directoryDynamicFilters),
    [directoryDynamicFilters]
  );

  const supportsSavedFilterEditing =
    audienceType === "dynamic" && (isCompetitorsCommonFollowersList || !shouldRenderCompetitorsShell);
  const editableFilters = supportsSavedFilterEditing
    ? isCompetitorsCommonFollowersList
      ? commonFollowerFilters
      : directoryDynamicFilters
    : null;
  const hasUnsavedFilterChanges = useMemo(() => {
    if (!supportsSavedFilterEditing || !editableFilters) return false;
    return (
      serializeCommonFollowersFilters(editableFilters) !==
      serializeCommonFollowersFilters(savedFilters)
    );
  }, [editableFilters, savedFilters, supportsSavedFilterEditing]);

  useEffect(() => {
    hasUnsavedFilterChangesRef.current = hasUnsavedFilterChanges;
  }, [hasUnsavedFilterChanges]);

  useEffect(() => {
    editableFiltersRef.current = cloneCommonFollowersFilters(editableFilters);
  }, [editableFilters]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    pageUrlRef.current = window.location.href;
  }, [shortId]);

  const persistAudienceFilters = useCallback(
    async (nextFilters: CommonFollowersFilters) => {
      if (!supportsSavedFilterEditing) return false;

      const nextFilterConfig = buildPersistedFilterConfig(audience?.filter_config, nextFilters);

      try {
        await updateAudience.mutateAsync({
          short_id: shortId,
          audience_name: audienceName,
          filter_config: nextFilterConfig,
        });
        setSavedFilters(cloneCommonFollowersFilters(nextFilters));
        toast({
          title: "Changes saved",
          description: "Your saved list filters have been updated.",
        });
        return true;
      } catch (error: unknown) {
        toast({
          title: "Could not save filters",
          description:
            error instanceof Error
              ? error.message
              : "Failed to save filters. Please try again.",
          variant: "destructive",
        });
        return false;
      }
    },
    [audience?.filter_config, audienceName, shortId, supportsSavedFilterEditing, toast, updateAudience]
  );

  const handleAudienceNameSave = useCallback(
    async (nextTitle: string) => {
      try {
        await updateAudience.mutateAsync({
          short_id: shortId,
          audience_name: nextTitle,
          filter_config: audience?.filter_config ?? null,
        });
        toast({
          title: "List renamed",
          description: "The saved list title has been updated.",
        });
        return true;
      } catch (error: unknown) {
        toast({
          title: "Could not rename list",
          description:
            error instanceof Error
              ? error.message
              : "Failed to rename the list. Please try again.",
          variant: "destructive",
        });
        return false;
      }
    },
    [audience?.filter_config, shortId, toast, updateAudience]
  );

  const handleSavedCommonFollowerFiltersChange = useCallback(
    (nextFilters: CommonFollowersFilters) => {
      setCommonFollowerFilters(nextFilters);
    },
    []
  );

  const handleDirectoryDynamicFiltersChange = useCallback(
    (nextFilters: CommonFollowersFilters) => {
      setDirectoryDynamicFilters(nextFilters);
    },
    []
  );

  const resetEditableFilters = useCallback(() => {
    if (!supportsSavedFilterEditing) return;

    const nextSavedFilters = cloneCommonFollowersFilters(savedFilters);
    if (isCompetitorsCommonFollowersList) {
      setCommonFollowerFilters(nextSavedFilters);
      return;
    }

    setDirectoryDynamicFilters(nextSavedFilters);
  }, [isCompetitorsCommonFollowersList, savedFilters, supportsSavedFilterEditing]);

  const handleSaveFilters = useCallback(async () => {
    if (!editableFilters) return;
    await persistAudienceFilters(editableFilters);
  }, [editableFilters, persistAudienceFilters]);

  const continueToUrl = useCallback(
    (targetUrl: string, method: "push" | "replace" = "push") => {
      if (typeof window === "undefined") return;

      const nextUrl = new URL(targetUrl, window.location.href);
      if (nextUrl.origin !== window.location.origin) {
        window.location.assign(nextUrl.toString());
        return;
      }

      const nextPath = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
      if (method === "replace") {
        router.replace(nextPath);
        return;
      }

      router.push(nextPath);
    },
    [router]
  );

  const queueNavigation = useCallback((navigate: () => void) => {
    if (!hasUnsavedFilterChangesRef.current) {
      bypassNavigationGuardRef.current = true;
      navigate();
      return;
    }

    pendingNavigationRef.current = navigate;
    setShowLeaveDialog(true);
  }, []);

  const handleStayOnPage = useCallback(() => {
    pendingNavigationRef.current = null;
    setShowLeaveDialog(false);
  }, []);

  const handleDiscardAndLeave = useCallback(() => {
    resetEditableFilters();
    const nextNavigation = pendingNavigationRef.current;
    pendingNavigationRef.current = null;
    setShowLeaveDialog(false);
    if (!nextNavigation) return;
    bypassNavigationGuardRef.current = true;
    nextNavigation();
  }, [resetEditableFilters]);

  const handleSaveAndLeave = useCallback(async () => {
    const nextNavigation = pendingNavigationRef.current;
    if (!nextNavigation) {
      setShowLeaveDialog(false);
      return;
    }

    setIsLeavingWithSave(true);
    const didSave = await persistAudienceFilters(editableFiltersRef.current);
    setIsLeavingWithSave(false);

    if (!didSave) return;

    pendingNavigationRef.current = null;
    setShowLeaveDialog(false);
    bypassNavigationGuardRef.current = true;
    nextNavigation();
  }, [persistAudienceFilters]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedFilterChangesRef.current || bypassNavigationGuardRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleDocumentClick = (event: MouseEvent) => {
      if (
        bypassNavigationGuardRef.current ||
        !hasUnsavedFilterChangesRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("javascript:")) return;

      const currentUrl = new URL(pageUrlRef.current || window.location.href, window.location.href);
      const nextUrl = new URL(anchor.href, currentUrl);

      const isHashOnlyChange =
        nextUrl.origin === currentUrl.origin &&
        nextUrl.pathname === currentUrl.pathname &&
        nextUrl.search === currentUrl.search &&
        nextUrl.hash !== currentUrl.hash;

      if (nextUrl.href === currentUrl.href || isHashOnlyChange) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      queueNavigation(() => continueToUrl(nextUrl.toString()));
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [continueToUrl, queueNavigation]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const originalPushState = window.history.pushState.bind(window.history);
    const originalReplaceState = window.history.replaceState.bind(window.history);

    const interceptNavigation =
      (method: "push" | "replace", original: typeof window.history.pushState) =>
      (data: unknown, unused: string, url?: string | URL | null) => {
        if (
          bypassNavigationGuardRef.current ||
          !hasUnsavedFilterChangesRef.current ||
          url == null
        ) {
          return original(data, unused, url);
        }

        const currentUrl = new URL(pageUrlRef.current || window.location.href, window.location.href);
        const nextUrl = new URL(String(url), currentUrl);
        const isHashOnlyChange =
          nextUrl.origin === currentUrl.origin &&
          nextUrl.pathname === currentUrl.pathname &&
          nextUrl.search === currentUrl.search &&
          nextUrl.hash !== currentUrl.hash;

        if (nextUrl.href === currentUrl.href || isHashOnlyChange) {
          return original(data, unused, url);
        }

        queueNavigation(() => continueToUrl(nextUrl.toString(), method));
        return;
      };

    window.history.pushState = interceptNavigation("push", originalPushState) as typeof window.history.pushState;
    window.history.replaceState = interceptNavigation("replace", originalReplaceState) as typeof window.history.replaceState;

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, [continueToUrl, queueNavigation]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      if (bypassNavigationGuardRef.current || !hasUnsavedFilterChangesRef.current) return;

      const attemptedUrl = window.location.href;
      const currentUrl = pageUrlRef.current;
      if (!currentUrl || attemptedUrl === currentUrl) return;

      bypassNavigationGuardRef.current = true;
      window.history.pushState(window.history.state, "", currentUrl);
      bypassNavigationGuardRef.current = false;

      queueNavigation(() => continueToUrl(attemptedUrl));
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [continueToUrl, queueNavigation]);

  const handleDelete = () => setShowDeleteDialog(true);

  const handleCancelCampaignPreparation = () => {
    if (campaignAbortControllerRef.current) {
      campaignAbortControllerRef.current.abort();
      campaignAbortControllerRef.current = null;
    }
    if (campaignLoadTimerRef.current) {
      clearTimeout(campaignLoadTimerRef.current);
      campaignLoadTimerRef.current = null;
    }
    setIsCampaignLoadLong(false);
    setIsRunningCampaign(false);
  };

  const handleRunCampaign = async () => {
    if (!audience) return;
    if (campaignAbortControllerRef.current) return;

    const abortController = new AbortController();
    campaignAbortControllerRef.current = abortController;
    setIsRunningCampaign(true);
    setIsCampaignLoadLong(false);
    if (campaignLoadTimerRef.current) {
      clearTimeout(campaignLoadTimerRef.current);
    }
    campaignLoadTimerRef.current = setTimeout(() => {
      setIsCampaignLoadLong(true);
    }, 10000);

    try {
      const template = getTemplateById("grow-verified-followers");
      if (!template) throw new Error("Template not found");

      const liteMembers = await getAudienceMembersLite({
        shortId,
        signal: abortController.signal,
      });
      const kolList = liteMembers.flatMap((member) => {
          const normalizedHandle = (member?.handle || "")
            .replace(/^@+/, "")
            .trim();
          if (!normalizedHandle) return [];
          return [{
            handle: `@${normalizedHandle}`,
            profile_image_url:
              typeof member?.profile_image_url === "string" &&
              member.profile_image_url.trim()
                ? member.profile_image_url.trim()
                : undefined,
          }];
        });

      const draftId = createDraft({
        ...template.data,
        eligibleKolListData: kolList,
        eligibility_type: "kol_list",
      });

      router.push(`/studio/campaigns/create/new?draftId=${draftId}&fromList=1`);
      toast({
        title: "Campaign draft created",
        description: `Loaded ${kolList.length} eligible KOLs from your list.`,
      });
    } catch (error: unknown) {
      if (isAbortError(error)) {
        return;
      }
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to create campaign. Please try again.",
        variant: "destructive",
      });
    } finally {
      if (campaignAbortControllerRef.current === abortController) {
        campaignAbortControllerRef.current = null;
      }
      if (campaignAbortControllerRef.current !== null) {
        return;
      }
      if (campaignLoadTimerRef.current) {
        clearTimeout(campaignLoadTimerRef.current);
        campaignLoadTimerRef.current = null;
      }
      setIsCampaignLoadLong(false);
      setIsRunningCampaign(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteAudience.mutateAsync({ short_id: shortId });
      toast({ title: "List deleted", description: `"${audienceName}" has been deleted.` });
      setShowDeleteDialog(false);
      bypassNavigationGuardRef.current = true;
      router.push("/saved-by-you");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to delete list. Please try again.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const audienceTitle = (
    <span className="flex min-w-0 items-center gap-2.5">
      <PageHeaderIconChip iconSrc="/icons/save.fill.svg" />
      <InlineEditableAudienceTitle
        title={audienceName}
        isSaving={updateAudience.isPending}
        onSave={handleAudienceNameSave}
      />
    </span>
  );
  const audienceTypeLabel = audience?.type === "dynamic" ? "Dynamic list" : "Custom list";
  const audienceMeta = (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0">
      <span>{audienceTypeLabel}</span>
      <span aria-hidden="true">&bull;</span>
      <span>Created on</span>
      <span>{formatAudienceMetaDate(audience?.created_at)}</span>
      <span aria-hidden="true">&bull;</span>
      <span>Last updated</span>
      <span>{formatAudienceMetaDate(audience?.updated_at)}</span>
    </span>
  );
  const savedListHeaderActions = (
    <div className="flex items-center gap-2 shrink-0">
      <SavedFilterActions
        isVisible={hasUnsavedFilterChanges}
        isSaving={updateAudience.isPending}
        onReset={resetEditableFilters}
        onSave={() => {
          void handleSaveFilters();
        }}
      />
      <Button
        variant="ghost"
        className="h-8 w-8 p-0 text-secondary-text hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-50"
        onClick={handleRunCampaign}
        disabled={isRunningCampaign}
        aria-label="Run outreach campaign"
      >
        <Play className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        className="h-8 w-8 p-0 shrink-0 text-secondary-text hover:text-red hover:bg-red/10"
        onClick={handleDelete}
        aria-label="Delete list"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
  const competitorsToolbarRightActions = tableInstance ? (
    <GlobalVisiblePopover
      table={tableInstance}
      trigger={() => (
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
          aria-label="All columns"
        >
          <SlidersHorizontalIcon className="h-4 w-4" />
        </button>
      )}
    />
  ) : (
    <button
      type="button"
      disabled
      className="inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] opacity-45"
      aria-label="All columns"
    >
      <SlidersHorizontalIcon className="h-4 w-4 text-secondary-text" />
    </button>
  );

  if (audienceLoading) {
    return (
      <div className="flex flex-col min-h-screen-minus-header overflow-hidden bg-primary-bg max-w-[1120px] mx-auto ">
        <div className="flex items-center justify-center flex-1">
          <AppLoaderIcon className="size-8" />
        </div>
      </div>
    );
  }

  if (!hasMounted) {
    return (
      <div className="flex flex-col min-h-screen-minus-header overflow-hidden bg-primary-bg max-w-[1120px] mx-auto ">
        <div className="flex items-center justify-center flex-1">
          <AppLoaderIcon className="size-8" />
        </div>
      </div>
    );
  }

  if (audienceError || !audience) {
    return (
      <div className="flex flex-col min-h-screen-minus-header overflow-hidden bg-primary-bg max-w-[1120px] mx-auto ">
        <div className="p-6">
          <Button
            variant="ghost"
            
            onClick={() => router.push("/saved-by-you")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to lists
          </Button>
          <p className="text-sm text-red">
            {audienceError
              ? (audienceError as Error).message
              : "List not found"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <PageViewport className="table-region-fill">
      <CampaignPreparingModal
        open={isRunningCampaign}
        isLongLoad={isCampaignLoadLong}
        onCancel={handleCancelCampaignPreparation}
      />

      <PageSection className="section-heading">
        <PageHeader
          title={audienceTitle}
          description={audienceMeta}
          action={savedListHeaderActions}
          className="mb-0"
        />
      </PageSection>

      <PageBody className="gap-3">
        <PageSection>
          {shouldRenderCompetitorsShell ? (
            <AccountTableToolbar
              filterPillsRow={
                isCompetitorsCommonFollowersList ? (
                  <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-body font-medium leading-4">
                    <CommonFollowersFilterPills
                      filters={commonFollowerFilters}
                      onFiltersChange={handleSavedCommonFollowerFiltersChange}
                      watchlistShortId={competitorsWatchlistShortId}
                      followedAuthorOptions={followedAuthorOptions}
                      tagOptions={tagOptions}
                    />
                  </div>
                ) : undefined
              }
              tableSummary={
                competitorsAccountCountLoading ? (
                  <div className="inline-flex min-h-8 items-center gap-2 text-[13px] font-normal text-secondary-text">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border border-tertiary-text border-t-transparent" />
                    <span>Loading accounts...</span>
                  </div>
                ) : (
                  <div
                    className="inline-flex min-h-8 items-center gap-3 text-[13px] font-normal"
                    style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
                  >
                    <span>
                      <span className="font-semibold text-secondary-text">
                        {isCompetitorsCommonFollowersList && activeCommonFollowerFilterCount > 0
                          ? `${(competitorsAccountCount ?? 0).toLocaleString()}/${(totalCommonFollowersCount ?? 0).toLocaleString()}`
                          : (competitorsAccountCount ?? 0).toLocaleString()}
                      </span>{" "}
                      accounts
                    </span>
                    <span className="text-tertiary-text">&bull;</span>
                    <span>
                      <span className="font-semibold text-secondary-text">
                        {competitorCount.toLocaleString()}
                      </span>{" "}
                      projects
                    </span>
                    {isCompetitorsCommonFollowersList ? (
                      <>
                        <span className="text-tertiary-text">&bull;</span>
                        <span>
                          <span className="font-semibold text-secondary-text">
                            {activeCommonFollowerFilterCount.toLocaleString()}
                          </span>{" "}
                          {activeCommonFollowerFilterCount === 1
                            ? "filter applied"
                            : "filters applied"}
                        </span>
                      </>
                    ) : null}
                  </div>
                )
              }
              searchTerm={
                isCompetitorsCommonFollowersList
                  ? commonFollowersSearchTerm
                  : competitorsSearchTerm
              }
              onSearchChange={
                isCompetitorsCommonFollowersList
                  ? handleCommonFollowersSearchChange
                  : setCompetitorsSearchTerm
              }
              sortOptions={
                (isCompetitorsCommonFollowersList
                  ? COMMON_FOLLOWERS_SORT_OPTIONS
                  : FANS_SORT_OPTIONS) as SortOption[]
              }
              currentSort={getCurrentSortValue(
                tableInstance,
                (isCompetitorsCommonFollowersList
                  ? COMMON_FOLLOWERS_SORT_OPTIONS
                  : FANS_SORT_OPTIONS) as SortOption[]
              )}
              onSortChange={(value) =>
                applySortOption(
                  tableInstance,
                  value,
                  (isCompetitorsCommonFollowersList
                    ? COMMON_FOLLOWERS_SORT_OPTIONS
                    : FANS_SORT_OPTIONS) as SortOption[]
                )
              }
              rightActions={competitorsToolbarRightActions}
              className={isCompetitorsCommonFollowersList ? "gap-6" : undefined}
            />
          ) : (
            <AccountTableToolbar
              filterPillsRow={
                audience.type === "dynamic" ? (
                  <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-body font-medium leading-4">
                    <CommonFollowersFilterPills
                      filters={directoryDynamicFilters}
                      onFiltersChange={handleDirectoryDynamicFiltersChange}
                      variant="directory"
                    />
                  </div>
                ) : undefined
              }
              tableSummary={
                <div
                  className="inline-flex items-center gap-3 text-[13px] font-normal"
                  style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
                >
                  <span>
                    <span className="font-semibold text-secondary-text">
                      {(dynamicListTotalCount ?? audience.items_count).toLocaleString()}
                    </span>{" "}
                    accounts
                  </span>
                  <span className="text-tertiary-text">&bull;</span>
                  <span>
                    <span className="font-semibold text-secondary-text">
                      {dynamicListActiveFilterCount}
                    </span>{" "}
                    {dynamicListActiveFilterCount === 1
                      ? "filter applied"
                      : "filters applied"}
                  </span>
                </div>
              }
              searchTerm={audience.type === "dynamic" ? directorySearchTerm : undefined}
              onSearchChange={
                audience.type === "dynamic" ? handleDirectorySearchChange : undefined
              }
              sortOptions={
                audience.type === "dynamic"
                  ? (STANDARD_SORT_OPTIONS as SortOption[])
                  : undefined
              }
              currentSort={
                audience.type === "dynamic"
                  ? getCurrentSortValue(
                      tableInstance,
                      STANDARD_SORT_OPTIONS as SortOption[]
                    )
                  : undefined
              }
              onSortChange={
                audience.type === "dynamic"
                  ? (value) =>
                      applySortOption(
                        tableInstance,
                        value,
                        STANDARD_SORT_OPTIONS as SortOption[]
                      )
                  : undefined
              }
              className={audience.type === "dynamic" ? "gap-6" : undefined}
            />
          )}
        </PageSection>

        <PageTableArea>
          {shouldRenderCompetitorsShell ? (
            isCompetitorsCommonFollowersList && competitorsWatchlistShortId ? (
              <CommonFollowersDynamicTable
                watchlistShortId={competitorsWatchlistShortId}
                filters={commonFollowerFilters}
                competitorImageMap={competitorImageMap}
                onTableInstance={handleCommonFollowersTableInstance}
                onTotalCountChange={setDynamicListTotalCount}
              />
            ) : competitorsWatchlistShortId ? (
              <CommonFansDynamicTable
                watchlistShortId={competitorsWatchlistShortId}
                competitorImageMap={competitorImageMap}
                searchTerm={competitorsSearchTerm}
                onTableInstance={handleFansTableInstance}
                onTotalCountChange={setDynamicListTotalCount}
              />
            ) : (
              <div className="flex h-64 items-center justify-center">
                <p className="text-sm text-secondary-text">
                  Watchlist not found in filter config.
                </p>
              </div>
            )
          ) : audience.type === "dynamic" ? (
            <DirectoryTable
              activeTab="all"
              filters={directoryFilters}
              onTableInstance={handleDirectoryTableInstance}
              onTotalCountChange={setDynamicListTotalCount}
            />
          ) : (
            <AudienceMembersTable
              shortId={shortId}
              onTableInstance={handleDirectoryTableInstance}
            />
          )}
        </PageTableArea>
      </PageBody>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-primary-card border-neutral-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary-text">Delete List</AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-text">
              Are you sure you want to delete &quot;{audienceName}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red hover:bg-red/90"
              disabled={deleteAudience.isPending}
            >
              {deleteAudience.isPending ? (
                <>
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={showLeaveDialog}
        onOpenChange={(nextOpen) => {
          setShowLeaveDialog(nextOpen);
          if (!nextOpen) {
            pendingNavigationRef.current = null;
          }
        }}
      >
        <DialogContent className="max-w-[440px] border-neutral-border bg-primary-card">
          <DialogHeader>
            <DialogTitle className="text-primary-text">Save changes before leaving?</DialogTitle>
            <DialogDescription className="text-secondary-text">
              You changed this saved list&apos;s filters. Save them before leaving, or discard them
              and keep the existing saved version.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-end sm:space-x-0">
            <Button
              type="button"
              variant="ghost"
              onClick={handleStayOnPage}
              disabled={isLeavingWithSave}
            >
              Keep editing
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleDiscardAndLeave}
              disabled={isLeavingWithSave}
            >
              Discard changes
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                void handleSaveAndLeave();
              }}
              disabled={isLeavingWithSave}
            >
              {isLeavingWithSave ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save and leave"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageViewport>
  );
}
