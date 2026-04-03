"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useHeader } from "@/contexts/HeaderContext";
import type { BreadcrumbSegment } from "@/contexts/HeaderContext";
import {
  useWatchlist,
  useCommonFollowersV2,
  useCommonFollowersFilterOptions,
  useAuthorDetails,
  useWatchlistAggregationStatus,
  useDeleteUserWatchlist,
  type CommonFollowersFilters,
  type CommonFollowersResponse,
  type AuthorDetailsResponse,
} from "@/features/competitors/api";
import CommonAudience from "@/features/competitors/components/CommonAudience";
import CommonFollowersFilterPills from "@/features/competitors/components/CommonFollowersFilterPills";
import { countActiveCommonFollowersFilters } from "@/features/competitors/common-followers-filters";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { EditListDialog } from "@/features/common-followers/components/EditListDialog";
import { SaveAsAudienceDropdown } from "@/features/common-followers/components/SaveAsAudienceDropdown";
import {
  ChevronLeft,
  Link2,
  SlidersHorizontalIcon,
  Trash2,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import {
  AccountTableToolbar,
  COMMON_FOLLOWERS_SORT_OPTIONS,
  applySortOption,
  getCurrentSortValue,
  type SortOption,
} from "@/components/account-table";
import { APP_URL } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";
import type * as Ttable from "@tanstack/react-table";
import type { CommonFollower } from "@/features/competitors/types";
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
import { useUser } from "@/lib/auth/context/user-context";
import { GlobalVisiblePopover } from "@/features/table/visible";

function uniqueSorted(arr: string[]): string[] {
  return [...new Set(arr.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}

function toArray(value: unknown): string[] {
  if (Array.isArray(value)) return value as string[];
  return [];
}

function CommonFollowersDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { setHeaderContent, setBreadcrumbOverride } = useHeader();
  const { toast } = useToast();
  const { user } = useUser();
  const shortId = params.shortId as string;
  const [hasMounted, setHasMounted] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [commonFollowerFilters, setCommonFollowerFilters] =
    useState<CommonFollowersFilters>({});
  const [currentTable, setCurrentTable] =
    useState<Ttable.Table<CommonFollower> | null>(null);
  const deleteWatchlist = useDeleteUserWatchlist();

  const {
    data: watchlistData,
    isLoading: watchlistLoading,
    error: watchlistError,
  } = useWatchlist(shortId);
  const commonFollowersQuery = useCommonFollowersV2(
    shortId,
    "watchlist_authors_followed_count_desc",
    commonFollowerFilters
  );
  const totalFollowersQuery = useCommonFollowersV2(
    shortId,
    "watchlist_authors_followed_count_desc"
  );
  const aggregationStatusQuery = useWatchlistAggregationStatus(shortId);
  const isProcessing =
    aggregationStatusQuery.data?.status === "pending" ||
    aggregationStatusQuery.data?.status === "processing" ||
    aggregationStatusQuery.data?.status === "waiting_for_dependencies";
  const authorHandles =
    watchlistData?.items?.map((i: { author_handle: string }) => i.author_handle) ??
    [];
  const authorDetailsQuery = useAuthorDetails(
    authorHandles,
    "followers_count_desc"
  );

  const filterOptionsQuery = useCommonFollowersFilterOptions(shortId);
  const followedAuthorOptions = useMemo(() => {
    return uniqueSorted(toArray(filterOptionsQuery.data?.watchlist_authors)).map(
      (value) => ({
        value: value.replace(/^@/, ""),
        label: `@${value.replace(/^@/, "")}`,
        selectedLabel: `@${value.replace(/^@/, "")}`,
      })
    );
  }, [filterOptionsQuery.data?.watchlist_authors]);

  const tagOptions = useMemo(() => {
    const tagValues = uniqueSorted(toArray(filterOptionsQuery.data?.tags));
    return tagValues.map((value) => ({
      value,
      label: formatCommonFollowersFacetValue(value),
      selectedLabel: formatCommonFollowersFacetValue(value),
    }));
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
      return next;
    });
  }, []);

  const competitorImageMap = useMemo(() => {
    const map = new Map<string, string>();
    if (authorDetailsQuery.data && "pages" in authorDetailsQuery.data) {
      const pages = (authorDetailsQuery.data as {
        pages: AuthorDetailsResponse[];
      }).pages;
      pages
        .flatMap((p) => p.result || [])
        .forEach(
          (a: { author_handle?: string; profile_image_url?: string }) => {
            if (a.author_handle && a.profile_image_url) {
              map.set(a.author_handle.toLowerCase(), a.profile_image_url);
            }
          }
        );
    }
    return map;
  }, [authorDetailsQuery.data]);

  const filteredAudience = useMemo(() => {
    if (commonFollowersQuery.data && "pages" in commonFollowersQuery.data) {
      const firstPage = (commonFollowersQuery.data as {
        pages: CommonFollowersResponse[];
      }).pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [commonFollowersQuery.data]);

  const totalAudience = useMemo(() => {
    if (totalFollowersQuery.data && "pages" in totalFollowersQuery.data) {
      const firstPage = (totalFollowersQuery.data as {
        pages: CommonFollowersResponse[];
      }).pages[0];
      return firstPage?.watchlist_info?.total_followers ?? null;
    }
    return null;
  }, [totalFollowersQuery.data]);

  const activeFilterCount = useMemo(
    () => countActiveCommonFollowersFilters(commonFollowerFilters),
    [commonFollowerFilters]
  );
  const isFilteredAudienceLoading =
    commonFollowersQuery.isLoading ||
    (commonFollowersQuery.isFetching &&
      !commonFollowersQuery.isFetchingNextPage);
  const isTotalAudienceLoading =
    totalFollowersQuery.isLoading ||
    (totalFollowersQuery.isFetching &&
      !totalFollowersQuery.isFetchingNextPage);
  const isAudienceCountLoading =
    activeFilterCount > 0
      ? isFilteredAudienceLoading || isTotalAudienceLoading
      : isTotalAudienceLoading;

  const displayAccounts = filteredAudience ?? totalAudience ?? 0;
  const displayTotalAccounts = totalAudience ?? 0;
  const shouldShowFraction =
    activeFilterCount > 0 &&
    totalAudience != null &&
    (filteredAudience ?? totalAudience) != null;

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    setHeaderContent(
      <Button
        variant="outline"
        size="icon"
        onClick={() => router.push("/common-followers")}
        className="h-8 w-8 rounded-full border-subtle-border text-tertiary-text hover:text-primary-text hover:bg-secondary-bg"
        aria-label="Back to lists"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
    );

    return () => setHeaderContent(null);
  }, [router, setHeaderContent]);

  useEffect(() => {
    if (!shortId) {
      return;
    }

    const nextBreadcrumbs: BreadcrumbSegment[] = [
      { label: "Common Followers", href: "/common-followers" },
    ];

    if (watchlistData?.watchlist_name) {
      nextBreadcrumbs.push({
        label: watchlistData.watchlist_name,
        href: `/common-followers/${shortId}`,
      });
    }

    setBreadcrumbOverride(nextBreadcrumbs);
    return () => setBreadcrumbOverride(null);
  }, [setBreadcrumbOverride, shortId, watchlistData?.watchlist_name]);

  if (!shortId) {
    router.replace("/common-followers");
    return null;
  }

  if (!hasMounted) {
    return (
      <div className="min-h-screen-minus-header flex items-center justify-center bg-primary-bg">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-red" />
      </div>
    );
  }

  if (watchlistLoading) {
    return (
      <div className="min-h-screen-minus-header flex items-center justify-center bg-primary-bg">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-red" />
      </div>
    );
  }

  if (watchlistError || !watchlistData) {
    return (
      <div className="min-h-screen-minus-header flex flex-col items-center justify-center gap-4 bg-primary-bg p-6">
        <p className="text-tertiary-text">List not found.</p>
        <Button variant="outline" onClick={() => router.push("/common-followers")}>
          Back to lists
        </Button>
      </div>
    );
  }

  const isOwner = watchlistData.ownership === "owned";

  const handleShareLink = async () => {
    const base = `${APP_URL}/common-followers/${shortId}`;
    const shareUrl = user?.referral_code
      ? `${base}?referral_code=${user.referral_code}`
      : base;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link copied",
        description:
          "Share this link with anyone on Dopamyn to give them view access.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to copy link.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteWatchlist = async () => {
    try {
      await deleteWatchlist.mutateAsync({ short_id: shortId });
      toast({
        title: "List deleted",
        description: `"${watchlistData.watchlist_name}" has been deleted.`,
      });
      setShowDeleteDialog(false);
      router.push("/common-followers");
    } catch (error: unknown) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to delete list. Please try again.",
        variant: "destructive",
      });
    }
  };

  const titleAction = isOwner ? (
    <div className="flex items-center gap-2 shrink-0">
      <Button
        variant="secondary"
        onClick={() => setShowEditDialog(true)}
        aria-label="Edit list name"
      >
        Edit
      </Button>
      <Button
        variant="ghost"
        className="h-8 w-8 shrink-0 p-0 text-red hover:bg-red/10 hover:text-red"
        onClick={() => setShowDeleteDialog(true)}
        aria-label="Delete list"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  ) : (
    <span className="rounded-md bg-subtle-bg px-2 py-1 text-xs text-tertiary-text">
      Shared list
    </span>
  );

  const rightActions = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleShareLink}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
        aria-label="Share"
      >
        <Link2 className="h-4 w-4" />
      </button>

      {isOwner ? (
        <SaveAsAudienceDropdown
          watchlistName={watchlistData.watchlist_name}
          activeFilters={commonFollowerFilters}
          watchlistShortId={shortId}
          filteredCount={filteredAudience ?? totalAudience}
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
      ) : null}

      {currentTable ? (
        <GlobalVisiblePopover
          table={currentTable}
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
      )}
    </div>
  );

  return (
    <PageViewport className="table-region-fill">
      {isProcessing ? (
        <PageSection>
          <div className="flex items-center gap-3 rounded-lg border border-subtle-border bg-subtle-bg/50 px-4 py-3 text-sm text-tertiary-text">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-tertiary-text border-t-transparent" />
            <span>
              We are analyzing the profiles of the users. Come back here after
              25-30 minutes.
            </span>
          </div>
        </PageSection>
      ) : null}

      <PageSection className="section-heading">
        <PageHeader
          title={watchlistData.watchlist_name}
          description="Discover overlap in followers across accounts in this list."
          action={titleAction}
          className="mb-0"
        />
      </PageSection>

      <PageBody className="gap-3">
        <PageSection>
          <AccountTableToolbar
            filterPillsRow={
              <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-body font-medium leading-4">
                <CommonFollowersFilterPills
                  filters={commonFollowerFilters}
                  onFiltersChange={setCommonFollowerFilters}
                  watchlistShortId={shortId}
                  followedAuthorOptions={followedAuthorOptions}
                  tagOptions={tagOptions}
                />
              </div>
            }
            tableSummary={
              isAudienceCountLoading ? (
                <div className="inline-flex min-h-8 items-center gap-2 text-[13px] font-normal text-secondary-text">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border border-tertiary-text border-t-transparent" />
                  <span>Loading accounts...</span>
                </div>
              ) : (
                <div
                  className="inline-flex min-h-8 items-center gap-3 text-[13px] font-normal"
                  style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
                >
                  <TableSummaryMetric
                    value={
                      shouldShowFraction
                        ? `${displayAccounts.toLocaleString()}/${displayTotalAccounts.toLocaleString()}`
                        : displayAccounts.toLocaleString()
                    }
                    label="accounts"
                  />
                  <span className="text-tertiary-text">&bull;</span>
                  <TableSummaryMetric
                    value={activeFilterCount.toLocaleString()}
                    label={
                      activeFilterCount === 1
                        ? "filter applied"
                        : "filters applied"
                    }
                  />
                </div>
              )
            }
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            sortOptions={COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[]}
            currentSort={getCurrentSortValue(
              currentTable,
              COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[]
            )}
            onSortChange={(value) =>
              applySortOption(
                currentTable,
                value,
                COMMON_FOLLOWERS_SORT_OPTIONS as SortOption[]
              )
            }
            rightActions={rightActions}
            className="gap-6"
          />
        </PageSection>

        <PageTableArea>
          <CommonAudience
            watchlistShortId={shortId}
            competitorImageMap={competitorImageMap}
            filters={commonFollowerFilters}
            onFiltersChange={setCommonFollowerFilters}
            onTableInstance={setCurrentTable}
          />
        </PageTableArea>
      </PageBody>

      {isOwner ? (
        <>
          <EditListDialog
            open={showEditDialog}
            onOpenChange={setShowEditDialog}
            shortId={shortId}
            currentName={watchlistData.watchlist_name}
            existingHandles={authorHandles}
            enableAccountEditor
          />

          <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete list?</AlertDialogTitle>
                <AlertDialogDescription>
                  {`This will remove "${watchlistData.watchlist_name}" from your Common Followers lists.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleteWatchlist.isPending}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={(event) => {
                    event.preventDefault();
                    void handleDeleteWatchlist();
                  }}
                  disabled={deleteWatchlist.isPending}
                  className="bg-red hover:bg-red/90"
                >
                  {deleteWatchlist.isPending ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </PageViewport>
  );
}

export default function CommonFollowersDetailPage() {
  return (
    // <SubscriptionGatedPage mockContent={<MockCommonAudiencePage />}>
    <CommonFollowersDetailContent />
    // </SubscriptionGatedPage>
  );
}
