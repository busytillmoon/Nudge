import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QuestEarningEntry } from "@/lib/types";
import { format, isValid } from "date-fns";
import { ArrowUpDown, ExternalLink, Loader2 } from "@/components/icons";
import { formatNumber, getTransactionUrl } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface QuestEarningsTableProps {
  initialEarnings: QuestEarningEntry[];
  onLoadMore: (
    start: number,
    limit: number,
    sortBy: SortOption
  ) => Promise<{
    earnings: QuestEarningEntry[];
  }>;
}

type SortOption =
  | "completed_at_desc"
  | "completed_at_asc"
  | "rewards_earned_desc"
  | "rewards_earned_asc"
  | "quest_title_asc"
  | "quest_title_desc"
  | "xp_earned_desc"
  | "xp_earned_asc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "completed_at_desc", label: "Newest First" },
  { value: "completed_at_asc", label: "Oldest First" },
  { value: "rewards_earned_desc", label: "Highest Rewards" },
  { value: "rewards_earned_asc", label: "Lowest Rewards" },
  { value: "quest_title_asc", label: "Campaign A-Z" },
  { value: "quest_title_desc", label: "Campaign Z-A" },
  { value: "xp_earned_desc", label: "Highest XP" },
  { value: "xp_earned_asc", label: "Lowest XP" },
];

export function QuestEarningsTable({
  initialEarnings,
  onLoadMore,
}: QuestEarningsTableProps) {
  const [earnings, setEarnings] = useState(initialEarnings);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement>(null);
  const [sortBy, setSortBy] = useState<SortOption>("completed_at_desc");

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && !isLoading && hasMore) {
        const loadMore = async () => {
          setIsLoading(true);
          try {
            const result = await onLoadMore(earnings.length, 10, sortBy);

            const batchCount = result.earnings?.length || 0;

            if (batchCount === 0) {
              setHasMore(false);
            } else {
              setEarnings((prev) => [...prev, ...result.earnings]);

              // If we received fewer than the requested limit, stop further loading
              if (batchCount < 10) {
                setHasMore(false);
              }
            }
          } catch (error) {
            console.error("Error loading more campaign earnings:", error);
          } finally {
            setIsLoading(false);
          }
        };
        loadMore();
      }
    },
    [isLoading, hasMore, onLoadMore, earnings.length, sortBy]
  );

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const observer = new IntersectionObserver(handleObserver, {
      root: null,
      rootMargin: "20px",
      threshold: 0.1,
    });

    observer.observe(element);

    return () => {
      if (element) {
        observer.unobserve(element);
      }
    };
  }, [handleObserver]);

  // Initialize with initial data
  useEffect(() => {
    setEarnings(initialEarnings);
    // If the initial batch is smaller than the page size, disable infinite scroll
    if (initialEarnings.length < 10) {
      setHasMore(false);
    } else {
      setHasMore(true);
    }
  }, [initialEarnings]);

  // Reset data when sort changes
  const prevSortBy = useRef<SortOption>(sortBy);
  useEffect(() => {
    if (prevSortBy.current !== sortBy) {
      prevSortBy.current = sortBy;
      // Reset earnings and refetch with new sort
      setEarnings([]);
      setHasMore(true);
      setIsLoading(true);

      const refetchData = async () => {
        try {
          const result = await onLoadMore(0, 10, sortBy);
          setEarnings(result.earnings);
          setHasMore(result.earnings.length >= 10);
        } catch (error) {
          console.error("Error refetching with new sort:", error);
        } finally {
          setIsLoading(false);
        }
      };
      refetchData();
    }
  }, [sortBy, onLoadMore]);

  // Use earnings directly (no frontend sorting - backend handles it)
  const sortedEarnings = earnings;

  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString);
    if (!isValid(date)) return "Invalid date";
    return format(date, "MMM d, yyyy");
  }, []);

  const handleSortChange = useCallback((value: SortOption) => {
    setSortBy(value);
  }, []);

  const getChainIcon = (chain: QuestEarningEntry["chain"]) => {
    const iconSize = "w-4 h-4";
    if (chain === "base") {
      return <img src="/base_circle.svg" alt="Base" className={iconSize} />;
    } else if (chain === "solana") {
      return <img src="/sol.svg" alt="Solana" className={iconSize} />;
    }
    return <img src="/eth.svg" alt="Ethereum" className={iconSize} />;
  };

  // Show loading state when refetching with new sort
  if (isLoading && sortedEarnings.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3 text-primary-text">
          <Loader2 className="w-6 h-6 animate-spin text-red" />
          <span className="text-lg font-medium">
            Loading campaign earnings...
          </span>
        </div>
      </div>
    );
  }

  // Show empty state only when not loading
  if (!isLoading && sortedEarnings.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <ExternalLink className="w-12 h-12 text-tertiary-text mx-auto mb-4" />
          <h3 className="text-lg font-medium text-primary-text mb-2">
            No Campaign Earnings Yet
          </h3>
          <p className="text-sm text-tertiary-text">
            Complete quest tasks to start earning rewards
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-end mb-4">
        <div className="flex items-center gap-2 w-full sm:w-auto">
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

      {/* Mobile Card View - Compact */}
      <div className="md:hidden space-y-3">
        {sortedEarnings.map((earning, index) => (
          <div
            key={`${earning.quest_id}-${earning.task_id}-${index}`}
            className="bg-secondary-bg rounded-lg p-3 border border-subtle-border shadow-sm"
          >
            <div className="flex items-center gap-3">
              {/* Title and Chain */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-2xs text-tertiary-text">
                      #{index + 1}
                    </span>
                    <h3 className="text-sm font-medium text-primary-text truncate">
                      {earning.quest_title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {getChainIcon(earning.chain)}
                    <span className="text-2xs text-tertiary-text">
                      {earning.chain.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats - Horizontal Layout */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-2xs text-tertiary-text">XP</div>
                  <div className="text-xs font-medium text-primary-text">
                    {earning.xp_earned && earning.xp_earned > 0
                      ? `+${formatNumber(earning.xp_earned)}`
                      : earning.xp_earned === 0
                      ? "0"
                      : "-"}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row - Date and Rewards */}
            <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-subtle-border">
              <div>
                <div className="text-2xs text-tertiary-text">Completed</div>
                <div className="text-xs text-primary-text">
                  {formatDate(earning.completed_at)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-md border border-subtle-border bg-secondary-bg px-2.5 py-1.5">
                <span className="text-2xs text-tertiary-text">Rewards</span>
                <span className="text-xs font-semibold text-primary-text">
                  {(earning.rewards_earned ?? earning.tokens_earned ?? 0) > 0
                    ? `${formatNumber(
                        earning.rewards_earned ?? earning.tokens_earned ?? 0
                      )}`
                    : "0"}
                </span>
                {(earning.transaction || earning.tx_hash) && (
                  <a
                    href={getTransactionUrl(
                      earning.chain,
                      earning.transaction || earning.tx_hash || ""
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red hover:text-red transition-colors ml-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block">
        <Table
          className={
            isLoading && sortedEarnings.length === 0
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
                Campaign Title
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Chain
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Completed At
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                XP Earned
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Rewards Earned
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedEarnings.map((earning, index) => (
              <TableRow
                key={`${earning.quest_id}-${earning.task_id}-${index}`}
                className="border-subtle-border hover:bg-secondary-bg"
              >
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-tertiary-text font-medium">
                    {index + 1}
                  </span>
                </TableCell>
                <TableCell className="p-2 md:p-3">
                  <div className="text-sm text-primary-text max-w-[200px] truncate">
                    {earning.quest_title}
                  </div>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <div className="flex items-center justify-center gap-2">
                    {getChainIcon(earning.chain)}
                    <span className="text-sm text-primary-text">
                      {earning.chain.toUpperCase()}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-primary-text">
                    {formatDate(earning.completed_at)}
                  </span>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-primary-text font-medium">
                    {earning.xp_earned && earning.xp_earned > 0
                      ? `+${formatNumber(earning.xp_earned)}XP `
                      : earning.xp_earned === 0
                      ? "0 XP"
                      : "-"}
                  </span>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <div className="flex justify-center items-center gap-2">
                    <span
                      className={`font-semibold text-sm px-4 py-2 rounded-full min-w-[100px] ${
                        (earning.rewards_earned ?? earning.tokens_earned ?? 0) >
                        0
                          ? "bg-inverse-text text-primary-text border border-primary-text"
                          : "bg-tertiary-bg text-tertiary-text border border-subtle-border"
                      }`}
                    >
                      {(earning.rewards_earned ?? earning.tokens_earned ?? 0) >
                      0
                        ? `💰 ${formatNumber(
                            earning.rewards_earned ?? earning.tokens_earned ?? 0
                          )}`
                        : "💰 0"}
                    </span>
                    {earning.transaction || earning.tx_hash ? (
                      <a
                        href={getTransactionUrl(
                          earning.chain,
                          earning.transaction || earning.tx_hash || ""
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red hover:text-red transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : (
                      <span className="text-tertiary-text text-sm">-</span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Infinite Scroll Loading */}
      {hasMore && (
        <div
          ref={observerTarget}
          className="flex items-center justify-center py-4 pb-20 md:pb-4"
        >
          {isLoading && <Loader2 className="w-6 h-6 animate-spin text-red" />}
        </div>
      )}
    </div>
  );
}
