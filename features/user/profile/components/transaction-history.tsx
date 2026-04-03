import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TransactionEntry } from "@/lib/types";
import { format, isValid } from "date-fns";
import { ArrowUpDown, ExternalLink, Loader2 } from "@/components/icons";
import { formatNumber, formatUsdAmount, getTransactionUrl } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { Target, Users2, Shield } from "@/components/icons";

interface TransactionHistoryProps {
  initialTransactions: TransactionEntry[];
  onLoadMore: (
    start: number,
    limit: number,
    sortBy: SortOption
  ) => Promise<{
    transactions: TransactionEntry[];
  }>;
}

type SortOption =
  | "created_at_desc"
  | "created_at_asc"
  | "amount_desc"
  | "amount_asc"
  | "type_asc"
  | "type_desc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "created_at_desc", label: "Newest First" },
  { value: "created_at_asc", label: "Oldest First" },
  { value: "amount_desc", label: "Highest Amount" },
  { value: "amount_asc", label: "Lowest Amount" },
  { value: "type_asc", label: "Type A-Z" },
  { value: "type_desc", label: "Type Z-A" },
];

export function TransactionHistory({
  initialTransactions,
  onLoadMore,
}: TransactionHistoryProps) {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement>(null);
  const [sortBy, setSortBy] = useState<SortOption>("created_at_desc");

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && !isLoading && hasMore) {
        const loadMore = async () => {
          setIsLoading(true);
          try {
            const result = await onLoadMore(transactions.length, 10, sortBy);

            if (result.transactions.length === 0) {
              setHasMore(false);
            } else {
              setTransactions((prev) => [...prev, ...result.transactions]);
            }
          } catch (error) {
            console.error("Error loading more transactions:", error);
          } finally {
            setIsLoading(false);
          }
        };
        loadMore();
      }
    },
    [isLoading, hasMore, onLoadMore, transactions.length, sortBy]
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
    setTransactions(initialTransactions);
  }, [initialTransactions]);

  // Reset data when sort changes
  const prevSortBy = useRef<SortOption>(sortBy);
  useEffect(() => {
    if (prevSortBy.current !== sortBy) {
      prevSortBy.current = sortBy;
      // Reset transactions and refetch with new sort
      setTransactions([]);
      setHasMore(true);
      setIsLoading(true);

      const refetchData = async () => {
        try {
          const result = await onLoadMore(0, 10, sortBy);
          setTransactions(result.transactions);
          setHasMore(result.transactions.length >= 10);
        } catch (error) {
          console.error("Error refetching with new sort:", error);
        } finally {
          setIsLoading(false);
        }
      };
      refetchData();
    }
  }, [sortBy, onLoadMore]);

  // Use transactions directly (no frontend sorting - backend handles it)
  const sortedTransactions = transactions;

  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString);
    if (!isValid(date)) return "Invalid date";
    return format(date, "MMM d, yyyy");
  }, []);

  const handleSortChange = useCallback((value: SortOption) => {
    setSortBy(value);
  }, []);

  const getTransactionTypeLabel = (tx: TransactionEntry) => {
    if (tx.type === "quest_earning") {
      return "Campaign Earning";
    }
    if (tx.type === "referral_bonus") {
      if (tx.reward_type === "CREATOR_REFERRAL") {
        return "Referral – Creator";
      }
      if (tx.reward_type === "PROJECT_REFERRAL") {
        return "Referral – Project";
      }
      return "Referral Bonus";
    }
    if (tx.type === "admin") {
      return "Admin";
    }
    return tx.type;
  };

  const getTransactionTypeIcon = (tx: TransactionEntry) => {
    if (tx.type === "quest_earning") {
      return <Target className="w-4 h-4 text-red" />;
    }
    if (tx.type === "referral_bonus") {
      return <Users2 className="w-4 h-4 text-red" />;
    }
    if (tx.type === "admin") {
      return <Shield className="w-4 h-4 text-red" />;
    }
    return <Target className="w-4 h-4 text-red" />;
  };

  const getChainIcon = (chain: TransactionEntry["chain"]) => {
    const iconSize = "w-4 h-4";
    if (chain === "base") {
      return <img src="/base_circle.svg" alt="Base" className={iconSize} />;
    } else if (chain === "solana") {
      return <img src="/sol.svg" alt="Solana" className={iconSize} />;
    } else if (chain === "ethereum") {
      return <img src="/eth.svg" alt="Ethereum" className={iconSize} />;
    }
    return <img src="/eth.svg" alt="Ethereum" className={iconSize} />;
  };

  const renderDescription = (transaction: TransactionEntry) => {
    return (
      <div className="text-sm text-primary-text max-w-[260px]">
        {transaction.description}
      </div>
    );
  };

  // Show loading state when refetching with new sort
  if (isLoading && sortedTransactions.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3 text-primary-text">
          <Loader2 className="w-6 h-6 animate-spin text-red" />
          <span className="text-lg font-medium">Loading transactions...</span>
        </div>
      </div>
    );
  }

  // Show empty state only when not loading
  if (!isLoading && sortedTransactions.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <ExternalLink className="w-12 h-12 text-tertiary-text mx-auto mb-4" />
          <h3 className="text-lg font-medium text-primary-text mb-2">
            No Transactions Yet
          </h3>
          <p className="text-sm text-tertiary-text">
            Your transaction history will appear here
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
        {sortedTransactions.map((transaction, index) => (
          <div
            key={transaction.id}
            className="bg-secondary-bg rounded-lg p-3 border border-subtle-border shadow-sm"
          >
            <div className="flex items-center gap-3">
              {/* Type and Description */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="shrink-0">
                  {getTransactionTypeIcon(transaction)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-2xs text-tertiary-text">
                      #{index + 1}
                    </span>
                    <span className="text-sm font-medium text-primary-text truncate">
                      {getTransactionTypeLabel(transaction)}
                    </span>
                  </div>
                  <div className="text-2xs text-tertiary-text line-clamp-1 truncate">
                    {transaction.description}
                  </div>
                </div>
              </div>

              {/* Stats - Horizontal Layout */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-2xs text-tertiary-text">Chain</div>
                  <div className="flex items-center gap-1 justify-end">
                    {getChainIcon(transaction.chain)}
                    <span className="text-xs font-medium text-primary-text">
                      {transaction.chain.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row - Date and Rewards */}
            <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-subtle-border">
              <div>
                <div className="text-2xs text-tertiary-text">Date</div>
                <div className="text-xs text-primary-text">
                  {formatDate(transaction.created_at)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-md border border-subtle-border bg-secondary-bg px-2.5 py-1.5">
                <span className="text-2xs text-tertiary-text">Amount</span>
                <span className="text-xs font-semibold text-primary-text">
                  {transaction.amount > 0
                    ? `$${formatUsdAmount(transaction.amount)}`
                    : "$0"}
                </span>
                {transaction.status === "pending" && (
                  <span className="text-2xs text-tertiary-text ml-1">
                    (P)
                  </span>
                )}
                {transaction.tx_hash && transaction.status === "completed" && (
                  <a
                    href={getTransactionUrl(
                      transaction.chain,
                      transaction.tx_hash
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
            isLoading && sortedTransactions.length === 0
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
                Type
              </TableHead>
              <TableHead className="text-primary-text font-semibold p-2 md:p-3">
                Description
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Chain
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Date
              </TableHead>
              <TableHead className="text-center text-primary-text font-semibold p-2 md:p-3">
                Rewards Earned
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTransactions.map((transaction, index) => (
              <TableRow
                key={transaction.id}
                className="border-subtle-border hover:bg-secondary-bg"
              >
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-tertiary-text font-medium">
                    {index + 1}
                  </span>
                </TableCell>
                <TableCell className="p-2 md:p-3">
                  <div className="flex items-center gap-2">
                    {getTransactionTypeIcon(transaction)}
                    <span className="text-sm text-primary-text font-medium">
                      {getTransactionTypeLabel(transaction)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="p-2 md:p-3">
                  {renderDescription(transaction)}
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <div className="flex items-center justify-center gap-2">
                    {getChainIcon(transaction.chain)}
                    <span className="text-sm text-primary-text">
                      {transaction.chain.toUpperCase()}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <span className="text-sm text-primary-text">
                    {formatDate(transaction.created_at)}
                  </span>
                </TableCell>
                <TableCell className="text-center p-2 md:p-3">
                  <TooltipProvider>
                    <div className="flex justify-center items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            className={`inline-flex flex-col items-center justify-center px-4 py-1.5 rounded-full min-w-[120px] text-center ${
                              transaction.status === "pending"
                                ? "bg-tertiary-bg text-primary-text border border-subtle-border"
                                : transaction.amount > 0
                                ? "bg-inverse-text text-primary-text border border-primary-text"
                                : "bg-tertiary-bg text-tertiary-text border border-subtle-border"
                            }`}
                          >
                            <span className="text-sm font-semibold leading-tight">
                              {transaction.amount > 0
                                ? `💰 $${formatUsdAmount(transaction.amount)}`
                                : "💰 $0"}
                            </span>
                            {transaction.status === "pending" && (
                              <span className="text-xs text-tertiary-text leading-tight mt-0.5">
                                Unclaimed
                              </span>
                            )}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          <p className="text-xs text-primary-text">
                            Full amount: ${transaction.amount}
                          </p>
                          {transaction.status === "pending" && (
                            <p className="text-xs text-tertiary-text mt-1">
                              This reward is not yet claimed. It will be paid
                              out once you trigger a claim and it crosses the
                              minimum threshold.
                            </p>
                          )}
                        </TooltipContent>
                      </Tooltip>

                      {transaction.tx_hash &&
                      transaction.status === "completed" ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <a
                              href={getTransactionUrl(
                                transaction.chain,
                                transaction.tx_hash
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-red hover:text-red transition-colors"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            <p className="text-xs text-primary-text">
                              Click to view this transaction on-chain.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <span className="text-tertiary-text text-sm">-</span>
                      )}
                    </div>
                  </TooltipProvider>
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
