"use client";

import { useUser } from "@/lib/auth/context/user-context";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useToast } from "@/hooks/use-toast";
import {
  QuestEarningEntry,
  TransactionEntry,
} from "@/lib/types";
import { Loader2 } from "@/components/icons";
import { InfoTooltip } from "@/components/InfoTooltip";
import { useEffect, useState, useRef } from "react";
import { ReferralTable } from "../../features/user/referral/components/table";
import { QuestEarningsTable } from "../../features/user/profile/components/earnings-table";
import { TransactionHistory } from "../../features/user/profile/components/transaction-history";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatNumber, formatUsdAmount } from "@/lib/utils";
import { MIN_REFERRAL_CLAIM_USD } from "@/lib/constants";
import { useReferralEarnings } from "@/hooks/useReferralEarnings";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip"; // Still needed for Claim button tooltip
import { Skeleton } from "@/components/ui/skeleton";
import { useJob } from "@/contexts/JobContext";

type MyEarningsClientProps = {
  embedded?: boolean;
  showHeader?: boolean;
};

export function MyEarningsClient({
  embedded = false,
  showHeader = true,
}: MyEarningsClientProps = {}) {
  const { toast } = useToast();
  const { user } = useUser();
  const [isScrolled, setIsScrolled] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);

  // New aggregated referral earnings + claim flow
  const {
    referrals: aggregatedReferrals,
    aggregates,
    loading: referralAggregatesLoading,
    claiming: isClaimingReferral,
    claimQueued,
    claimReferralEarnings,
    refetchReferralEarnings,
  } = useReferralEarnings();
  const [claimJobId, setClaimJobId] = useState<string | null>(null);
  const claimJob = useJob(claimJobId);

  // Earnings summary state (new comprehensive endpoint)
  const [earningsSummary, setEarningsSummary] = useState<{
    referral_earnings: {
      direct_referrals: number;
      total_referrals: number;
      total_claimed: number;
      total_pending: number;
      total_lifetime: number;
    };
    campaign_earnings: number;
    campaigns_completed: number;
    total_participations: number;
    total_wins: number;
    total_earnings: number;
  } | null>(null);
  const [earningsSummaryLoading, setEarningsSummaryLoading] = useState(true);
  const [earningsSummaryError, setEarningsSummaryError] = useState<
    string | null
  >(null);

  // Campaign earnings state (for the table, not summary)
  const [questEarningsLoading, setQuestEarningsLoading] = useState(false);
  const [questEarnings, setQuestEarnings] = useState<QuestEarningEntry[]>([]);
  const [questEarningsPage, setQuestEarningsPage] = useState(0);
  const [hasMoreQuestEarnings, setHasMoreQuestEarnings] = useState(false);
  const questEarningsPerPage = 50;
  const hasLoadedQuestEarnings = useRef(false);

  // Transaction history state - dummy data

  // Handle scroll for sticky tabs
  useEffect(() => {
    let tabsInitialTop: number | null = null;

    const handleScroll = () => {
      if (tabsRef.current) {
        // Store initial position on first scroll
        if (tabsInitialTop === null) {
          tabsInitialTop =
            tabsRef.current.getBoundingClientRect().top + window.scrollY;
        }

        const scrollY = window.scrollY || window.pageYOffset;
        // Sticky when scrolled past the tabs' original position
        setIsScrolled(scrollY >= tabsInitialTop! - 100); // 100px threshold to account for header
      }
    };

    // Initial check after a small delay to ensure DOM is ready
    const timeoutId = setTimeout(() => {
      handleScroll();
    }, 100);

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  // Fetch comprehensive earnings summary on mount
  useEffect(() => {
    if (!user) return;

    const fetchEarningsSummary = async () => {
      try {
        setEarningsSummaryLoading(true);
        setEarningsSummaryError(null);
        const token = await getClerkToken();
        if (!token) {
          throw new Error("No authentication token found");
        }

        const response = await fetch("/api/user/earnings/summary", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (data?.result) {
          setEarningsSummary(data.result);
        }
      } catch (error: any) {
        console.error("Error fetching earnings summary:", error);
        setEarningsSummaryError(
          error.message || "Failed to fetch earnings summary"
        );
      } finally {
        setEarningsSummaryLoading(false);
      }
    };

    fetchEarningsSummary();
  }, [user]);

  // Fetch campaign earnings on mount (for the table, not summary)
  useEffect(() => {
    if (!user) return;
    if (hasLoadedQuestEarnings.current) return;
    hasLoadedQuestEarnings.current = true;
    fetchQuestEarnings();
  }, [user]);
  const [transactionHistoryLoading, setTransactionHistoryLoading] =
    useState(false);
  const [transactionHistory, setTransactionHistory] = useState<
    TransactionEntry[]
  >([]);
  const [transactionTotal, setTransactionTotal] = useState(0);
  const [transactionHistoryPage, setTransactionHistoryPage] = useState(0);
  const [hasMoreTransactionHistory, setHasMoreTransactionHistory] =
    useState(false);
  const transactionHistoryPerPage = 20;

  // Use comprehensive earnings summary (new endpoint) - no client-side calculations needed
  const campaignEarnings = earningsSummary?.campaign_earnings ?? 0;
  const referralTotalLifetime =
    earningsSummary?.referral_earnings.total_lifetime ?? 0;
  const referralPending = earningsSummary?.referral_earnings.total_pending ?? 0;
  const referralClaimed = earningsSummary?.referral_earnings.total_claimed ?? 0;
  const campaignsCompleted = earningsSummary?.campaigns_completed ?? 0;
  const directReferrals =
    earningsSummary?.referral_earnings.direct_referrals ?? 0;
  const totalReferrals =
    earningsSummary?.referral_earnings.total_referrals ?? 0;
  const totalParticipations = earningsSummary?.total_participations ?? 0;
  const totalWins = earningsSummary?.total_wins ?? 0;
  const totalEarnings = earningsSummary?.total_earnings ?? 0;

  // Fallback to old aggregates if new summary not available yet (for backward compatibility)
  const pendingUsd =
    earningsSummary?.referral_earnings.total_pending ??
    aggregates?.pending_usd ??
    0;
  const isLoadingSummary = earningsSummaryLoading || referralAggregatesLoading;
  const isClaimDisabled =
    isLoadingSummary ||
    pendingUsd < MIN_REFERRAL_CLAIM_USD ||
    isClaimingReferral ||
    claimQueued;
  const canClaim =
    !isLoadingSummary &&
    !isClaimingReferral &&
    !claimQueued &&
    pendingUsd >= MIN_REFERRAL_CLAIM_USD;
  const disabledClaimTooltipText = claimQueued
    ? "Your referral claim is queued and will be processed on-chain shortly."
    : pendingUsd < MIN_REFERRAL_CLAIM_USD
      ? `Claim becomes available once your pending referral rewards are at least $${MIN_REFERRAL_CLAIM_USD.toFixed(
        2
      )}.`
      : "Claiming is temporarily unavailable. Please try again in a moment.";

  // Loading state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load more campaign earnings (dummy data)
  const fetchQuestEarnings = async () => {
    try {
      setQuestEarningsLoading(true);
      const token = (await getClerkToken()) || "";
      if (!token) {
        throw new Error("No authentication token found");
      }

      const response = await fetch(
        "/api/user/quest-earnings?sort_by=completed_at_desc&start=0&limit=10",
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
      if (data?.result?.quests) {
        setQuestEarnings(data.result.quests);
        setHasMoreQuestEarnings(data.result.quests.length >= 10);
      }
    } catch (error) {
      console.error("Error fetching campaign earnings:", error);
    } finally {
      setQuestEarningsLoading(false);
    }
  };

  const loadMoreQuestEarnings = async (
    start: number,
    limit: number,
    sortBy: string
  ) => {
    try {
      const token = (await getClerkToken()) || "";
      if (!token) {
        throw new Error("No authentication token found");
      }

      const response = await fetch(
        `/api/user/quest-earnings?sort_by=${sortBy}&start=${start}&limit=${limit}`,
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
      return {
        earnings: data?.result?.quests || [],
      };
    } catch (error) {
      console.error("Error loading more campaign earnings:", error);
      return { earnings: [] };
    }
  };

  // Load transaction history (initial + pagination)
  const loadMoreTransactionHistory = async (
    start: number,
    limit: number,
    sortBy: string = "created_at_desc"
  ) => {
    try {
      const token = (await getClerkToken()) || "";
      if (!token) {
        throw new Error("No authentication token found");
      }

      // If we've already loaded everything, short-circuit
      if (transactionTotal && start >= transactionTotal) {
        return { transactions: [] };
      }

      const response = await fetch(
        `/api/user/transaction-history?sort_by=${sortBy}&start=${start}&limit=${limit}`,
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

      const json = await response.json();
      const payload = json?.data || json?.result;

      if (!payload || !Array.isArray(payload.transactions)) {
        return { transactions: [] };
      }

      const mapped: TransactionEntry[] = payload.transactions.map(
        (tx: any, idx: number): TransactionEntry => {
          const rewardType: string = tx.reward_type || "";
          let type: TransactionEntry["type"] = "quest_earning";
          if (rewardType === "QUEST") {
            type = "quest_earning";
          } else if (
            rewardType === "CREATOR_REFERRAL" ||
            rewardType === "PROJECT_REFERRAL"
          ) {
            type = "referral_bonus";
          } else if (rewardType === "ADMIN") {
            type = "admin";
          }

          let description = "";
          if (rewardType === "QUEST") {
            description = tx.quest_title || "Untitled Quest";
          } else if (
            rewardType === "CREATOR_REFERRAL" ||
            rewardType === "PROJECT_REFERRAL"
          ) {
            const handle = tx.referral_used_by
              ? `@${tx.referral_used_by.replace(/^@/, "")}`
              : "";
            if (handle && tx.quest_title) {
              description = `${handle} – ${tx.quest_title}`;
            } else {
              description = handle || tx.quest_title || "Referral reward";
            }
          } else {
            description = tx.type_label || "Admin reward";
          }

          const status: TransactionEntry["status"] =
            tx.status === "pending" ? "pending" : "completed";

          return {
            id:
              tx.id?.toString() ||
              `${tx.chain || "chain"}-${tx.index || idx}-${tx.created_at}`,
            type,
            description,
            amount: tx.usd_value ?? 0,
            token_symbol: "", // not provided in new API
            chain: tx.chain || "base",
            status,
            created_at: tx.created_at,
            tx_hash: tx.tx_hash || undefined,
            related_quest_id: tx.quest_id,
            reward_type: rewardType as any,
          };
        }
      );

      // Update total if provided
      if (typeof payload.total === "number") {
        setTransactionTotal(payload.total);
      }

      return { transactions: mapped };
    } catch (error) {
      console.error("Error loading transaction history:", error);
      return { transactions: [] };
    }
  };

  // When referral claim job completes, refresh earnings summary and transaction history
  useEffect(() => {
    if (!claimJob) return;
    if (claimJob.status !== "completed") return;

    // Refresh comprehensive earnings summary and transactions from the beginning
    (async () => {
      try {
        // Refresh the comprehensive earnings summary
        const token = await getClerkToken();
        if (token) {
          const response = await fetch("/api/user/earnings/summary", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          });
          if (response.ok) {
            const data = await response.json();
            if (data?.result) {
              setEarningsSummary(data.result);
            }
          }
        }

        // Also refresh old referral data for backward compatibility
        await refetchReferralEarnings();

        // Refresh transaction history
        const result = await loadMoreTransactionHistory(
          0,
          transactionHistoryPerPage,
          "created_at_desc"
        );
        setTransactionHistory(result.transactions);
      } catch {
        // Best-effort refresh; errors are non-fatal here
      }
    })();
  }, [
    claimJob,
    refetchReferralEarnings,
    loadMoreTransactionHistory,
    transactionHistoryPerPage,
  ]);

  // Initial transaction history fetch on mount
  useEffect(() => {
    if (!user) return;
    if (transactionHistory.length > 0) return;

    const fetchInitialTransactions = async () => {
      setTransactionHistoryLoading(true);
      const result = await loadMoreTransactionHistory(
        0,
        transactionHistoryPerPage,
        "created_at_desc"
      );
      setTransactionHistory(result.transactions);
      setTransactionHistoryLoading(false);
    };

    fetchInitialTransactions();
  }, [user, transactionHistory.length]);

  if (!user) {
    return (
      <div
        className={
          embedded
            ? "flex min-h-[280px] items-center justify-center rounded-[24px] border border-subtle-border bg-primary-card p-6"
            : "min-h-screen bg-primary-bg flex items-center justify-center"
        }
      >
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary-text mb-4">
            Please connect your account
          </h1>
          <p className="text-tertiary-text">
            You need to be logged in to view your earnings.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className={
          embedded
            ? "rounded-[24px] border border-subtle-border bg-primary-card p-6"
            : "min-h-screen bg-primary-bg"
        }
      >
        <div
          className={
            embedded
              ? "px-0 py-0"
              : "max-w-6xl mx-auto px-2 sm:px-2 md:px-2 lg:px-0 py-8 pt-20 sm:pt-8"
          }
        >
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3 text-primary-text">
              <Loader2 className="w-8 h-8 animate-spin text-red" />
              <span className="text-xl font-medium">
                Loading your earnings...
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={
          embedded
            ? "flex min-h-[280px] items-center justify-center rounded-[24px] border border-subtle-border bg-primary-card p-6"
            : "min-h-screen bg-primary-bg flex items-center justify-center"
        }
      >
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary-text mb-2">Error</h1>
          <p className="text-tertiary-text mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-primary-bg text-primary-text px-4 py-2 rounded-lg hover:bg-inverse-text transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        embedded ? "px-0 py-0" : "min-h-screen bg-primary-bg px-0 py-8 pt-20 sm:pt-4"
      }
    >
      <div>
        {showHeader && (
          <div className="sm:mt-12 mb-4 sm:mb-6">
            <h1 className="text-3xl font-heading font-bold text-primary-text mb-1 sm:mb-2">
              Your Earnings
            </h1>
            <p className="text-secondary-text">
              Track referral rewards and campaign payouts in one place
            </p>
          </div>
        )}

        {/* Primary Earnings Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 mb-2 sm:mb-2">
          {/* Total Earnings - Hero Card */}
          <div className="bg-gradient-to-br from-secondary-bg to-secondary-bg rounded-xl backdrop-blur-sm p-4 border border-red sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <p className="text-xs text-tertiary-text font-medium uppercase tracking-wide">
                    Total Earnings
                  </p>
                  <InfoTooltip
                    content="Combined total of all earnings from campaigns and referrals"
                    side="top"
                  />
                </div>
                {earningsSummaryLoading ? (
                  <Skeleton className="h-7 w-28 bg-tertiary-bg" />
                ) : (
                  <p className="text-2xl font-bold text-primary-text">
                    ${formatUsdAmount(totalEarnings)}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 rounded-full bg-red flex items-center justify-center">
                <span className="text-2xl">💰</span>
              </div>
            </div>
          </div>

          {/* Campaign Earnings */}
          <div className="bg-secondary-bg rounded-xl backdrop-blur-sm p-4 border border-subtle-border">
            <div className="flex items-center gap-1.5 mb-1.5">
              <p className="text-xs text-tertiary-text font-medium">
                Campaign Earnings
              </p>
              <InfoTooltip
                content="Total USD earned from completing campaigns"
                side="top"
              />
            </div>
            {earningsSummaryLoading ? (
              <Skeleton className="h-6 w-20 bg-tertiary-bg" />
            ) : (
              <p className="text-xl font-bold text-primary-text">
                ${formatUsdAmount(campaignEarnings)}
              </p>
            )}
          </div>

          {/* Referral Rewards */}
          <div className="bg-secondary-bg rounded-xl backdrop-blur-sm p-4 border border-subtle-border">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <p className="text-xs text-tertiary-text font-medium">
                    Referral Rewards
                  </p>
                  <InfoTooltip
                    content="Total USD earned from your referral network. Pending rewards become claimable once each token balance reaches at least $1."
                    side="top"
                  />
                </div>
                {isLoadingSummary ? (
                  <>
                    <Skeleton className="h-6 w-20 mb-1.5 bg-tertiary-bg" />
                    <Skeleton className="h-3 w-24 bg-tertiary-bg" />
                  </>
                ) : (
                  <>
                    <p className="text-xl font-bold text-primary-text">
                      ${formatUsdAmount(referralTotalLifetime)}
                    </p>
                    <p className="text-2xs text-tertiary-text mt-0.5">
                      Pending: ${formatUsdAmount(referralPending)}
                    </p>
                  </>
                )}
              </div>
              <div className="flex-shrink-0">
                {canClaim ? (
                  <Button
                    variant="default"

                    className="h-8 px-3 text-xs"
                    disabled={isClaimDisabled}
                    onClick={async () => {
                      try {
                        const res = await claimReferralEarnings();
                        const newJobId =
                          (res as any)?.result?.job_id ||
                          (res as any)?.job_id ||
                          null;
                        if (newJobId) {
                          setClaimJobId(newJobId);
                        }
                      } catch {
                        // Error & toast are already handled in the hook
                      }
                    }}
                  >
                    {isClaimingReferral && (
                      <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                    )}
                    Claim
                  </Button>
                ) : (
                  <TooltipProvider>
                    <Tooltip delayDuration={200}>
                      <TooltipTrigger asChild>
                        <span className="inline-flex">
                          <Button
                            variant="default"

                            className="h-8 px-3 text-xs pointer-events-auto opacity-75"
                            disabled
                          >
                            {(referralAggregatesLoading ||
                              isClaimingReferral) && (
                                <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                              )}
                            {claimQueued ? "Queued" : "Claim"}
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent
                        side="bottom"
                        align="end"
                        className="max-w-xs z-50"
                        sideOffset={5}
                      >
                        <p className="text-xs text-primary-text">
                          {disabledClaimTooltipText}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 mb-6 sm:mb-8">
          <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-3 border border-subtle-border">
            <div className="flex items-center gap-1.5 mb-1">
              <p className="text-2xs text-tertiary-text font-medium uppercase tracking-wide">
                Direct Referrals
              </p>
              <InfoTooltip
                content="Number of users who directly used your referral code (Level 1 only)"
                side="top"
              />
            </div>
            {earningsSummaryLoading ? (
              <Skeleton className="h-5 w-12 bg-tertiary-bg" />
            ) : (
              <>
                <p className="text-lg font-bold text-primary-text">
                  {formatNumber(directReferrals)}
                </p>
                <p className="text-[9px] text-tertiary-text mt-0.5">L1 only</p>
              </>
            )}
          </div>

          <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-3 border border-subtle-border">
            <div className="flex items-center gap-1.5 mb-1">
              <p className="text-2xs text-tertiary-text font-medium uppercase tracking-wide">
                Network
              </p>
              <InfoTooltip
                content="Total referral network size including all levels (L1-L4) who have generated earnings"
                side="top"
              />
            </div>
            {earningsSummaryLoading ? (
              <Skeleton className="h-5 w-12 bg-tertiary-bg" />
            ) : (
              <>
                <p className="text-lg font-bold text-primary-text">
                  {formatNumber(totalReferrals)}
                </p>
                <p className="text-[9px] text-tertiary-text mt-0.5">L1-L4</p>
              </>
            )}
          </div>

          <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-3 border border-subtle-border">
            <div className="flex items-center gap-1.5 mb-1">
              <p className="text-2xs text-tertiary-text font-medium uppercase tracking-wide">
                Participations
              </p>
              <InfoTooltip
                content="Total number of campaigns you have participated in"
                side="top"
              />
            </div>
            {earningsSummaryLoading ? (
              <Skeleton className="h-5 w-12 bg-tertiary-bg" />
            ) : (
              <p className="text-lg font-bold text-primary-text">
                {formatNumber(totalParticipations)}
              </p>
            )}
          </div>

          <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-3 border border-subtle-border">
            <div className="flex items-center gap-1.5 mb-1">
              <p className="text-2xs text-tertiary-text font-medium uppercase tracking-wide">
                Wins
              </p>
              <InfoTooltip
                content="Number of campaigns you completed and received payment for"
                side="top"
              />
            </div>
            {earningsSummaryLoading ? (
              <Skeleton className="h-5 w-12 bg-tertiary-bg" />
            ) : (
              <p className="text-lg font-bold text-primary-text">
                {formatNumber(totalWins)}
              </p>
            )}
          </div>

          <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-3 border border-subtle-border">
            <div className="flex items-center gap-1.5 mb-1">
              <p className="text-2xs text-tertiary-text font-medium uppercase tracking-wide">
                Win Rate
              </p>
              <InfoTooltip
                content="Percentage of campaigns you won out of total participations (Wins ÷ Participations)"
                side="top"
              />
            </div>
            {earningsSummaryLoading ? (
              <Skeleton className="h-5 w-12 bg-tertiary-bg" />
            ) : (
              <p className="text-lg font-bold text-primary-text">
                {totalParticipations > 0
                  ? `${((totalWins / totalParticipations) * 100).toFixed(0)}%`
                  : "0%"}
              </p>
            )}
          </div>
        </div>

        {/* Earnings Tabs */}
        <Tabs defaultValue="referrals" className="w-full">
          {/* Mobile: Full width underline style, Desktop: Centered button style */}
          <div
            ref={tabsRef}
            className={`flex justify-center mb-2 transition-all ${isScrolled
                ? "sticky top-[var(--app-sticky-top)] z-30 bg-primary-bg/95 backdrop-blur-sm border-b border-subtle-border pb-3 pt-3 -mx-2 px-2 sm:-mx-4 sm:px-4 md:-mx-6 md:px-6 lg:-mx-0 lg:px-0"
                : "relative"
              }`}
          >
            <TabsList className="w-full sm:w-auto inline-flex space-x-0 sm:space-x-1 bg-transparent sm:bg-secondary-bg rounded-none sm:rounded-lg p-0 border-0 sm:border border-b border-subtle-border sm:border-b-0">
              <TabsTrigger
                value="referrals"
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-2 px-2 sm:px-4 font-medium text-xs sm:text-sm transition-all rounded-none sm:rounded-md border-b-2 sm:border-b-0 border-transparent sm:border-transparent text-tertiary-text hover:text-primary-text hover:bg-transparent sm:hover:bg-tertiary-bg data-[state=active]:bg-transparent sm:data-[state=active]:bg-red data-[state=active]:text-primary-text data-[state=active]:border-b-2 sm:data-[state=active]:border-b-0 data-[state=active]:border-red sm:data-[state=active]:border-red sm:data-[state=active]:border"
              >
                <svg
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                <span className="truncate">Referrals</span>
              </TabsTrigger>
              <TabsTrigger
                value="campaigns"
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-2 px-2 sm:px-4 font-medium text-xs sm:text-sm transition-all rounded-none sm:rounded-md border-b-2 sm:border-b-0 border-transparent sm:border-transparent text-tertiary-text hover:text-primary-text hover:bg-transparent sm:hover:bg-tertiary-bg data-[state=active]:bg-transparent sm:data-[state=active]:bg-red data-[state=active]:text-primary-text data-[state=active]:border-b-2 sm:data-[state=active]:border-b-0 data-[state=active]:border-red sm:data-[state=active]:border-red sm:data-[state=active]:border"
              >
                <svg
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="truncate">Campaigns</span>
              </TabsTrigger>
              <TabsTrigger
                value="transactions"
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-2 px-2 sm:px-4 font-medium text-xs sm:text-sm transition-all rounded-none sm:rounded-md border-b-2 sm:border-b-0 border-transparent sm:border-transparent text-tertiary-text hover:text-primary-text hover:bg-transparent sm:hover:bg-tertiary-bg data-[state=active]:bg-transparent sm:data-[state=active]:bg-red data-[state=active]:text-primary-text data-[state=active]:border-b-2 sm:data-[state=active]:border-b-0 data-[state=active]:border-red sm:data-[state=active]:border-red sm:data-[state=active]:border"
              >
                <svg
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
                </svg>
                <span className="truncate">All Txns</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="referrals" className="mt-6">
            <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-2">
              {/* <p className="text-xs text-tertiary-text mb-4">
                Referral rewards are tracked in USD and become claimable once each
                token balance reaches at least $1.
              </p> */}
              <ReferralTable
                initialReferrals={aggregatedReferrals}
                initialPartialReferrals={[]}
              />
            </div>
          </TabsContent>

          <TabsContent value="campaigns" className="mt-6">
            <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-2">
              <QuestEarningsTable
                initialEarnings={questEarnings}
                onLoadMore={loadMoreQuestEarnings}
              />
            </div>
          </TabsContent>

          <TabsContent value="transactions" className="mt-6">
            <div className="bg-secondary-bg rounded-lg backdrop-blur-sm p-2">
              <TransactionHistory
                initialTransactions={transactionHistory}
                onLoadMore={loadMoreTransactionHistory}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
