import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReferralEntry } from "@/lib/types";
import { format, isValid } from "date-fns";
import { ExternalLink, Loader2 } from "@/components/icons";
import { formatNumber, formatUsdAmount } from "@/lib/utils";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useCallback, useEffect, useState, useRef } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface ReferralTableProps {
  initialReferrals?: ReferralEntry[];
  initialPartialReferrals?: ReferralEntry[];
  onLoadMore?: (
    start: number,
    limit: number
  ) => Promise<{
    referrals: ReferralEntry[];
    partialReferrals: ReferralEntry[];
  }>;
}

type SortOption =
  | "x_handle_asc"
  | "x_handle_desc"
  | "followers_count_asc"
  | "followers_count_desc"
  | "smart_followers_count_asc"
  | "smart_followers_count_desc"
  | "last_used_time_asc"
  | "last_used_time_desc"
  | "reward_earned_asc"
  | "reward_earned_desc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "last_used_time_desc", label: "Newest First" },
  { value: "last_used_time_asc", label: "Oldest First" },
  { value: "reward_earned_desc", label: "Highest Earnings" },
  { value: "reward_earned_asc", label: "Lowest Earnings" },
  { value: "x_handle_asc", label: "Username A-Z" },
  { value: "x_handle_desc", label: "Username Z-A" },
  // { value: "followers_count_desc", label: "Followers High-Low" },
  // { value: "followers_count_asc", label: "Followers Low-High" },
  // { value: "smart_followers_count_desc", label: "Smart Followers High-Low" },
  // { value: "smart_followers_count_asc", label: "Smart Followers Low-High" },
];

export function ReferralTable({
  initialReferrals = [],
  initialPartialReferrals = [],
  onLoadMore,
}: ReferralTableProps) {
  const [referrals, setReferrals] = useState<ReferralEntry[]>(initialReferrals);
  const [partialReferrals, setPartialReferrals] = useState<ReferralEntry[]>(
    initialPartialReferrals
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("reward_earned_desc");
  const [includeZeroEarnings, setIncludeZeroEarnings] = useState(false);
  const [start, setStart] = useState(0);
  const [limit] = useState(10);
  const [totalReferrals, setTotalReferrals] = useState(0);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Helper function to transform API response to ReferralEntry
  const transformApiResponse = useCallback(
    (apiReferral: any): ReferralEntry => {
      const claimed = apiReferral.claimed_reward ?? 0;
      const pending = apiReferral.pending_reward ?? 0;
      const total =
        apiReferral.total_reward != null
          ? apiReferral.total_reward
          : claimed + pending;

      return {
        x_handle: apiReferral.x_handle,
        used_time: apiReferral.last_used_time || apiReferral.used_time || null,
        followers_count: apiReferral.followers_count ?? null,
        smart_followers_count: apiReferral.smart_followers_count ?? null,
        reward_earned:
          apiReferral.reward_earned ??
          apiReferral.total_reward ??
          apiReferral.pending_reward ??
          apiReferral.claimed_reward ??
          0,
        claimed_reward: claimed,
        pending_reward: pending,
        total_reward: total,
        profile_image_url: apiReferral.profile_image_url ?? null,
        remaining_action: apiReferral.remaining_action,
      };
    },
    []
  );

  // Fetch referrals from API
  const fetchReferrals = useCallback(
    async (
      startOffset: number,
      limitSize: number,
      sortParam: SortOption,
      includeZero: boolean
    ) => {
      try {
        const token = await getClerkToken();
        if (!token) {
          throw new Error("No authentication token found");
        }

        const params = new URLSearchParams({
          start: startOffset.toString(),
          limit: limitSize.toString(),
          sort_by: sortParam,
          include_zero_earnings: includeZero.toString(),
        });

        const response = await fetch(
          `/api/user/referral-earnings?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (data?.result?.referrals || data?.data?.referrals) {
          const referralsData = data.result?.referrals || data.data?.referrals;
          const transformedReferrals = referralsData.map(transformApiResponse);
          return {
            referrals: transformedReferrals,
            partialReferrals: [],
            total:
              data.result?.total_referrals || data.data?.total_referrals || 0,
          };
        }
        return { referrals: [], partialReferrals: [], total: 0 };
      } catch (error) {
        console.error("Error fetching referrals:", error);
        return { referrals: [], partialReferrals: [], total: 0 };
      }
    },
    [transformApiResponse]
  );

  const isInitialMount = useRef(true);

  // Initial fetch on mount
  useEffect(() => {
    const loadInitialData = async () => {
      // If we already have initial data (e.g. from a hook), don't fetch more
      if (initialReferrals.length > 0) {
        return;
      }

      // Only fetch if no initial data provided and we intend to page from API
      setIsInitialLoading(true);
      try {
        const result = await fetchReferrals(
          0,
          limit,
          sortBy,
          includeZeroEarnings
        );
        setReferrals(result.referrals);
        setPartialReferrals(result.partialReferrals);
        setTotalReferrals(result.total);
      } catch (error) {
        console.error("Error loading initial referrals:", error);
      } finally {
        setIsInitialLoading(false);
      }
    };
    loadInitialData();
    isInitialMount.current = false;
  }, []); // Only run on mount

  // Track previous sort/filter to detect changes
  const prevSortBy = useRef<SortOption>(sortBy);
  const prevIncludeZeroEarnings = useRef<boolean>(includeZeroEarnings);

  // Refetch when sort or filter changes (reset to first page)
  useEffect(() => {
    if (isInitialMount.current) {
      prevSortBy.current = sortBy;
      prevIncludeZeroEarnings.current = includeZeroEarnings;
      return;
    }

    // Check if sort or filter actually changed
    const sortChanged = prevSortBy.current !== sortBy;
    const filterChanged =
      prevIncludeZeroEarnings.current !== includeZeroEarnings;

    if (sortChanged || filterChanged) {
      prevSortBy.current = sortBy;
      prevIncludeZeroEarnings.current = includeZeroEarnings;

      const refetchData = async () => {
        setIsLoading(true);
        setStart(0); // Reset to first page when sort or filter changes
        try {
          const result = await fetchReferrals(
            0,
            limit,
            sortBy,
            includeZeroEarnings
          );
          setReferrals(result.referrals);
          setPartialReferrals(result.partialReferrals);
          setTotalReferrals(result.total);
        } catch (error) {
          console.error("Error refetching referrals:", error);
        } finally {
          setIsLoading(false);
        }
      };
      refetchData();
    }
  }, [sortBy, includeZeroEarnings, fetchReferrals, limit]);

  // Handle lazy loading pagination (append new items)
  const prevStart = useRef<number>(start);
  useEffect(() => {
    if (isInitialMount.current) {
      prevStart.current = start;
      return;
    }
    // Only fetch if start actually changed and it's not 0 (which is handled by sort/filter effect)
    if (prevStart.current === start) return;
    if (start === 0 && prevStart.current === 0) return; // Skip if both are 0

    // If start increased (loading more), append to existing referrals
    const isLoadingMore = start > prevStart.current;
    prevStart.current = start;

    const loadPage = async () => {
      setIsLoading(true);
      try {
        const result = await fetchReferrals(
          start,
          limit,
          sortBy,
          includeZeroEarnings
        );
        if (isLoadingMore) {
          // Append new referrals to existing ones
          setReferrals((prev) => [...prev, ...result.referrals]);
          setPartialReferrals((prev) => [...prev, ...result.partialReferrals]);
        } else {
          // Replace (shouldn't happen in lazy loading, but keep for safety)
          setReferrals(result.referrals);
          setPartialReferrals(result.partialReferrals);
        }
        setTotalReferrals(result.total);
      } catch (error) {
        console.error("Error loading page:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadPage();
  }, [start, fetchReferrals, limit, sortBy, includeZeroEarnings]);

  // Initialize with initial data when provided (only on mount)
  useEffect(() => {
    if (initialReferrals.length > 0 && isInitialMount.current) {
      setReferrals(initialReferrals);
      setPartialReferrals(initialPartialReferrals);
      // Set total from initial data if available
      if (initialReferrals.length > 0) {
        // Estimate total - this will be updated when we fetch
        setTotalReferrals(initialReferrals.length);
      }
    }
  }, [initialReferrals, initialPartialReferrals]);

  // Combine completed and partial referrals
  const allReferrals = [...referrals, ...partialReferrals];

  const formatDate = useCallback((dateString: string | null) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    if (!isValid(date)) return "—";
    return format(date, "MMM d, yyyy");
  }, []);

  const handleSortChange = (value: SortOption) => {
    setSortBy(value);
    setStart(0); // Reset to first page
  };

  const handleFilterChange = (checked: boolean) => {
    // Switch is checked = hide 0 balances = includeZeroEarnings = false
    // Switch is unchecked = show all = includeZeroEarnings = true
    setIncludeZeroEarnings(!checked);
    setStart(0); // Reset to first page
    // Clear referrals and show loading state when filter changes
    setReferrals([]);
    setPartialReferrals([]);
    setIsLoading(true);
  };

  // Lazy loading with IntersectionObserver
  useEffect(() => {
    if (!loadMoreRef.current || isLoading || start + limit >= totalReferrals) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          !isLoading &&
          start + limit < totalReferrals
        ) {
          // Load next page
          setStart((prev) => prev + limit);
        }
      },
      {
        root: null,
        rootMargin: "100px", // Start loading 100px before reaching the bottom
        threshold: 0.1,
      }
    );

    observer.observe(loadMoreRef.current);

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [isLoading, start, limit, totalReferrals]);

  if ((isInitialLoading || isLoading) && allReferrals.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3 text-primary-text">
          <Loader2 className="w-6 h-6 animate-spin text-red" />
          <span className="text-lg font-medium">Loading referrals...</span>
        </div>
      </div>
    );
  }

  if (!isInitialLoading && !isLoading && allReferrals.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <ExternalLink className="w-12 h-12 text-tertiary-text mx-auto mb-4" />
          <h3 className="text-lg font-medium text-primary-text mb-2">
            No Referrals Yet
          </h3>
          <p className="text-sm text-tertiary-text">
            Share your referral link to start earning rewards
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter and Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-end">
        <div className="flex items-center gap-4 sm:gap-4 w-full sm:w-auto">
          {/* Hide 0 balances toggle */}
          <div className="flex items-center gap-2">
            <Label
              htmlFor="hide-zero-switch"
              className="text-sm text-primary-text whitespace-nowrap"
            >
              Hide zeros:
            </Label>
            <Switch
              id="hide-zero-switch"
              checked={!includeZeroEarnings}
              onCheckedChange={handleFilterChange}
              className="data-[state=checked]:bg-red data-[state=unchecked]:bg-tertiary-bg hover:data-[state=unchecked]:bg-tertiary-bg"
            />
          </div>

          {/* Sort by */}
          <div className="flex items-center gap-2">
            <Label
              htmlFor="sort-select"
              className="text-sm text-primary-text whitespace-nowrap"
            >
              Sort by:
            </Label>
            <Select value={sortBy} onValueChange={handleSortChange}>
              <SelectTrigger
                id="sort-select"
                className="w-full sm:w-[200px] bg-secondary-bg border-subtle-border text-primary-text"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-secondary-bg border-subtle-border">
                {SORT_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="text-primary-text focus:bg-tertiary-bg focus:text-primary-text"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Mobile Card View - Compact */}
      <div className="md:hidden space-y-3">
        {allReferrals.map((referral, index) => (
          <div
            key={referral.x_handle + index}
            className="bg-secondary-bg rounded-lg p-3 border border-subtle-border shadow-sm"
          >
            <div className="flex items-center gap-3">
              {/* Avatar and Handle */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-tertiary-bg flex items-center justify-center text-2xs font-semibold uppercase text-primary-text shrink-0">
                  {referral.profile_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={referral.profile_image_url}
                      alt={referral.x_handle}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    referral.x_handle
                      ?.replace("@", "")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <a
                    href={`https://x.com/${referral.x_handle?.replace(
                      "@",
                      ""
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary-text hover:text-red transition-colors flex items-center gap-1"
                  >
                    <span className="truncate">{referral.x_handle}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  <div className="text-2xs text-tertiary-text">
                    #{start + index + 1}
                  </div>
                </div>
              </div>

              {/* Stats - Horizontal Layout */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-2xs text-tertiary-text">
                    Followers
                  </div>
                  <div className="text-xs font-medium text-primary-text">
                    {formatNumber(referral.followers_count || 0)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xs text-tertiary-text">Smart</div>
                  <div className="text-xs font-medium text-primary-text">
                    {formatNumber(referral.smart_followers_count || 0)}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row - Last Reward and Total Rewards (Mobile) */}
            <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-subtle-border">
              <div>
                <div className="text-2xs text-tertiary-text">
                  Last Reward
                </div>
                <div className="text-xs text-primary-text">
                  {formatDate(referral.used_time)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-md border border-subtle-border bg-secondary-bg px-2.5 py-1.5">
                <span className="text-2xs text-tertiary-text">Total</span>
                <span className="text-xs font-semibold text-primary-text">
                  $
                  {formatUsdAmount(
                    (referral.pending_reward ?? 0) +
                      (referral.claimed_reward ?? 0)
                  )}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block">
        <Table
          className={
            isLoading && allReferrals.length > 0
              ? "opacity-50 pointer-events-none"
              : ""
          }
        >
          <TableHeader>
            <TableRow className="border-subtle-border hover:bg-secondary-bg">
              <TableHead className="text-primary-text font-semibold w-12 p-2 md:p-3">
                #
              </TableHead>
              <TableHead className="text-primary-text font-semibold p-2 md:p-3">
                𝕏 Handle
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Followers
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Smart Followers
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Last Reward
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Rewards (USD)
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allReferrals.map((referral, index) => (
              <TableRow
                key={referral.x_handle + index}
                className="border-subtle-border hover:bg-secondary-bg"
              >
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-tertiary-text font-medium">
                    {start + index + 1}
                  </span>
                </TableCell>
                <TableCell className="p-2 md:p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-tertiary-bg flex items-center justify-center text-xs font-semibold uppercase text-primary-text">
                      {referral.profile_image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={referral.profile_image_url}
                          alt={referral.x_handle}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        referral.x_handle
                          ?.replace("@", "")
                          .slice(0, 2)
                          .toUpperCase()
                      )}
                    </div>
                    <a
                      href={`https://x.com/${referral.x_handle?.replace(
                        "@",
                        ""
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary-text hover:text-red transition-colors flex items-center gap-2"
                    >
                      {referral.x_handle}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-primary-text font-medium">
                    {formatNumber(referral.followers_count || 0)}
                  </span>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-primary-text font-medium">
                    {formatNumber(referral.smart_followers_count || 0)}
                  </span>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-primary-text">
                    {formatDate(referral.used_time)}
                  </span>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <div className="flex flex-col items-center gap-1">
                    <span className="inline-flex items-center justify-center rounded-full border border-subtle-border bg-secondary-bg px-3 py-1 text-xs text-primary-text">
                      <span className="text-tertiary-text mr-1">Pending:</span>
                      <span className="font-semibold">
                        ${formatUsdAmount(referral.pending_reward ?? 0)}
                      </span>
                    </span>
                    <span className="inline-flex items-center justify-center rounded-full border border-subtle-border bg-secondary-bg px-3 py-1 text-xs text-primary-text">
                      <span className="text-tertiary-text mr-1">Claimed:</span>
                      <span className="font-semibold">
                        ${formatUsdAmount(referral.claimed_reward ?? 0)}
                      </span>
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Lazy loading trigger and loading indicator */}
      {start + limit < totalReferrals && (
        <div
          ref={loadMoreRef}
          className="flex items-center justify-center py-4 pb-20 md:pb-4"
        >
          {isLoading && (
            <div className="flex items-center gap-2 text-tertiary-text">
              <Loader2 className="w-5 h-5 animate-spin text-red" />
              <span className="text-sm">Loading more...</span>
            </div>
          )}
        </div>
      )}

      {/* End of list indicator */}
      {start + limit >= totalReferrals && allReferrals.length > 0 && (
        <div className="flex items-center justify-center py-4 pb-20 md:pb-4">
          <span className="text-xs text-tertiary-text">
            Showing all {totalReferrals} referral
            {totalReferrals !== 1 ? "s" : ""}
          </span>
        </div>
      )}
    </div>
  );
}
