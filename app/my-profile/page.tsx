"use client";

import { useUser } from "@/lib/auth/context/user-context";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { DopamynSettings } from "@/features/settings/components/DopamynSettings";
import { useToast } from "@/hooks/use-toast";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { useRouter } from "next/navigation";
import {
  QuestEarningEntry,
  TransactionEntry,
} from "@/lib/types";
import {
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Users,
  UserPlus,
  RadioTower,
  Settings,
  Link2,
  ChevronRight,
  Gem,
  RefreshCcw,
} from "@/components/icons";
import { useEffect, useState, useRef } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatNumber, formatUsdAmount, getTransactionUrl } from "@/lib/utils";
import { chainIcon } from "@/lib/helper";
import { MIN_REFERRAL_CLAIM_USD } from "@/lib/constants";
import { useReferralEarnings } from "@/hooks/useReferralEarnings";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useJob } from "@/contexts/JobContext";
import { useDominantColor } from "@/hooks/useDominantColor";
// import { ProfileDNACompactCard } from "@/features/profile-dna/components/ProfileDNACompactCard";
// import { ProfileDNAIntelligenceSection } from "@/features/profile-dna/components/ProfileDNAIntelligenceSection";
// import { ProfileDNASections } from "@/features/profile-dna/components/ProfileDNASections";
// import { getProfileDNAIntelligence } from "@/features/profile-dna/intelligence";
// import { useProfileDNA } from "@/features/profile-dna/useProfileDNA";

import { format } from "date-fns";

import { APP_URL } from "@/lib/constants";
import { getBestProfileImageUrl } from "@/lib/profile-image";

export default function MyProfile() {
  const { toast } = useToast();
  const { user } = useUser();
  const router = useRouter();
  const { isAuthenticated, login, getTwitterHandle, isProcessing } =
    useTwitterDatabaseSync();
  const bestProfileImage = getBestProfileImageUrl(user?.profile_image_url || undefined);
  const { dominantColor } = useDominantColor(
    bestProfileImage ?? undefined,
    !!bestProfileImage
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [isReferralCopied, setIsReferralCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshStats = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const token = await getClerkToken();
      if (!token) throw new Error("No auth token");
      const response = await fetch("/api/auth/refresh-profile", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      toast({ title: "Stats refreshed", description: "Your profile stats have been updated." });
    } catch {
      toast({ title: "Refresh failed", description: "Could not refresh stats. Try again shortly.", variant: "destructive" });
    } finally {
      setIsRefreshing(false);
    }
  };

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

  // Transaction history state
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
  const domain = APP_URL;
  // const { dna } = useProfileDNA();
  // const dnaIntelligence = getProfileDNAIntelligence(user?.x_handle);

  // DOPE points history state
  const [pointsHistoryLoading, setPointsHistoryLoading] = useState(false);
  const [pointsHistory, setPointsHistory] = useState<
    { reward_type: string; label: string; points: number; referral_used_by?: string | null; created_at?: string | null }[]
  >([]);
  const [pointsHistoryTotal, setPointsHistoryTotal] = useState(0);
  const hasLoadedPointsHistory = useRef(false);

  // Handle scroll for sticky tabs
  useEffect(() => {
    let tabsInitialTop: number | null = null;
    const handleScroll = () => {
      if (tabsRef.current) {
        if (tabsInitialTop === null) {
          tabsInitialTop =
            tabsRef.current.getBoundingClientRect().top + window.scrollY;
        }

        const scrollY = window.scrollY || window.pageYOffset;
        setIsScrolled(scrollY >= tabsInitialTop! - 100);
      }
    };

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

  // Fetch campaign earnings on mount
  useEffect(() => {
    if (!user) return;
    if (hasLoadedQuestEarnings.current) return;
    hasLoadedQuestEarnings.current = true;
    fetchQuestEarnings();
  }, [user]);

  // Fetch DOPE points history on mount
  useEffect(() => {
    if (!user) return;
    if (hasLoadedPointsHistory.current) return;
    hasLoadedPointsHistory.current = true;

    const fetchPointsHistory = async () => {
      setPointsHistoryLoading(true);
      try {
        const token = await getClerkToken();
        if (!token) return;
        const res = await fetch("/api/user/points-history?limit=50", {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.result) {
          setPointsHistory(data.result.entries ?? []);
          setPointsHistoryTotal(data.result.total ?? 0);
        }
      } catch (e) {
        console.error("Error fetching points history:", e);
      } finally {
        setPointsHistoryLoading(false);
      }
    };

    fetchPointsHistory();
  }, [user]);

  // Use comprehensive earnings summary
  const campaignEarnings = earningsSummary?.campaign_earnings ?? 0;
  const referralTotalLifetime =
    earningsSummary?.referral_earnings.total_lifetime ?? 0;
  const referralPending = earningsSummary?.referral_earnings.total_pending ?? 0;
  const referralClaimed = earningsSummary?.referral_earnings.total_claimed ?? 0;
  const totalEarnings = earningsSummary?.total_earnings ?? 0;

  // Fallback to old aggregates if new summary not available yet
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

  // Load more campaign earnings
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

  // Load transaction history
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
            token_symbol: "",
            chain: tx.chain || "base",
            status,
            created_at: tx.created_at,
            tx_hash: tx.tx_hash || undefined,
            related_quest_id: tx.quest_id,
            reward_type: rewardType as any,
          };
        }
      );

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

    (async () => {
      try {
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

        await refetchReferralEarnings();

        const result = await loadMoreTransactionHistory(
          0,
          transactionHistoryPerPage,
          "created_at_desc"
        );
        setTransactionHistory(result.transactions);
      } catch {
        // Best-effort refresh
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

  // Filter transactions by type for tabs
  const allTransactions = transactionHistory;
  const campaignTransactions = transactionHistory.filter(
    (tx) => tx.type === "quest_earning"
  );
  const referralTransactions = transactionHistory.filter(
    (tx) => tx.type === "referral_bonus"
  );

  // Profile completion checklist - using shared hook
  const {
    hasWallet,
    hasTelegram,
    hasConnectedX,
    followsDopamyn,
    completedCount,
    completionPercentage,
  } = useProfileCompletion();

  // Handle Telegram bot join
  const handleTelegramJoin = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Login Required",
        description:
          "Please login with 𝕏 to get quest and campaign notifications",
        duration: 3000,
      });
      login();
      return;
    }

    const twitterHandle = getTwitterHandle();

    if (!twitterHandle) {
      toast({
        title: "Error",
        description:
          "Unable to get your 𝕏 handle. Please try logging in again.",
        duration: 3000,
      });
      return;
    }

    try {
      const response = await fetch("/api/encrypt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: twitterHandle }),
      });

      if (!response.ok) {
        throw new Error("Failed to encrypt handle");
      }

      const { encryptedText } = await response.json();
      const telegramBotUrl = `https://t.me/dopamynfunbot?start=${encryptedText}`;
      window.open(telegramBotUrl, "_blank");

      toast({
        title: "Redirecting to Telegram",
        description: "Opening Telegram bot in a new tab...",
        duration: 2000,
      });
    } catch (error) {
      console.error("Failed to encrypt handle:", error);
      toast({
        title: "Error",
        description: "Failed to prepare secure connection. Please try again.",
        duration: 3000,
      });
    }
  };

  // Handle follow dopamyn on 𝕏
  const handleFollowDopamyn = () => {
    window.open(
      "https://x.com/intent/follow?screen_name=dopamyn_fun",
      "_blank"
    );
  };

  // Handle connect wallet
  const handleConnectWallet = () => {
    router.push("/add-wallets");
  };

  // Handle connect X
  const handleConnectX = () => {
    if (!isAuthenticated) {
      login();
    }
  };

  const profileCompletionItems = [
    {
      label: "Connect wallet",
      completed: hasWallet,
      action: handleConnectWallet,
    },
    {
      label: "Join TG bot",
      completed: hasTelegram,
      action: handleTelegramJoin,
    },
    {
      label: "Connect 𝕏",
      completed: hasConnectedX,
      action: handleConnectX,
    },
    {
      label: "Follow dopamyn_fun on 𝕏",
      completed: followsDopamyn,
      action: handleFollowDopamyn,
    },
  ];

  // Member since calculation - using a default date if not available
  const memberSinceDays: number = 4; // Default to 4 days as shown in image
  const memberSinceText =
    memberSinceDays === 0
      ? "Today"
      : memberSinceDays === 1
        ? "1 day"
        : `${memberSinceDays} days`;

  // Referral URL
  const referralUrl = user?.referral_code
    ? `${domain}?referral_code=${user.referral_code}`
    : "";

  const copyReferralLink = () => {
    if (!referralUrl) return;
    navigator.clipboard.writeText(referralUrl);
    setIsReferralCopied(true);
    setTimeout(() => setIsReferralCopied(false), 1500);
    toast({ title: "Referral link copied" });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-primary-bg flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary-text mb-4">
            Please connect your account
          </h1>
          <p className="text-tertiary-text">
            You need to be logged in to view your profile.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen-minus-header rounded-2xl bg-secondary-bg px-0 py-4 pt-4 sm:px-4 sm:py-6 sm:mt-4">
      <div>
        {/* Profile Header Card */}
        <div className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
            {/* Left: Avatar + Name Section - 50% width on desktop */}
            <div className="w-full sm:w-1/2 flex items-center gap-3 sm:gap-4">
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div
                  className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden"
                  style={{
                    borderColor:
                      dominantColor && dominantColor !== "#000000"
                        ? `${dominantColor}80`
                        : "rgba(255, 128, 128, 0.5)",
                  }}
                >
                  {bestProfileImage ? (
                    <img
                      src={bestProfileImage}
                      alt={user.name || user.x_handle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-primary-bg flex items-center justify-center">
                      <Users className="w-10 h-10 text-primary-text" />
                    </div>
                  )}
                </div>
              </div>

              {/* User Info and Metrics */}
              <div className="flex-1 min-w-0">
                {/* Username and Badge */}
                <div className="flex items-center gap-2 mb-0 flex-wrap">
                  <h2 className="text-lg sm:text-2xl font-heading font-bold text-primary-text truncate">
                    {user.name || user.x_handle}
                  </h2>
                  <XVerificationIndicator isVerified={user.is_verified} />
                </div>

                {/* Engagement Metrics (below username) */}
                {/* <div className="flex items-center gap-4 mb-2">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-tertiary-text" />
                    <span className="text-sm font-medium text-primary-text">
                      {formatNumber(user.followers || 0)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-tertiary-text" />
                    <span className="text-sm font-medium text-primary-text">
                      {formatNumber(user.smart_followers || 0)}
                    </span>
                  </div>
                </div> */}
              </div>
            </div>

            {/* Right: Follower Statistics - 50% width on desktop */}
            <div className="w-full sm:w-1/2 items-start sm:items-center flex flex-row sm:flex-row gap-4 sm:gap-6 relative">
              {/* Followers Section - 50% of right section */}
              <div className="flex flex-col flex-1 sm:flex-1 sm:w-1/2">
                <div className="flex items-center gap-1.5 mb-1">
                  <Users className="w-4 h-4 text-tertiary-text" />
                  <span className="text-xs text-tertiary-text font-medium">
                    Followers
                  </span>
                </div>
                <span className="text-lg sm:text-xl font-bold text-primary-text">
                  {formatNumber(user.followers || 0)}
                </span>
              </div>

              {/* Smart Followers Section - 50% of right section */}
              <div className="flex flex-col flex-1 sm:flex-1 sm:w-1/2">
                <div className="flex items-center gap-1.5 mb-1">
                  <svg
                    className="w-4 h-4 text-tertiary-text"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="text-xs text-tertiary-text font-medium">
                    Smart Followers
                  </span>
                </div>
                <span className="text-lg sm:text-xl font-bold text-primary-text">
                  {formatNumber(user.smart_followers || 0)}
                </span>
              </div>

              {/* Refresh stats button */}
              <button
                onClick={refreshStats}
                disabled={isRefreshing}
                className="absolute top-0 right-0 flex items-center gap-1.5 text-xs text-tertiary-text hover:text-primary-text transition-colors disabled:opacity-50"
                title="Refresh your stats from X"
              >
                <RefreshCcw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                <span>{isRefreshing ? "Refreshing…" : "Refresh stats"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* <div className="mb-4 space-y-4 sm:mb-6">
          <ProfileDNACompactCard dna={dna} />
          <ProfileDNASections dna={dna} />
          {dnaIntelligence ? (
            <ProfileDNAIntelligenceSection intelligence={dnaIntelligence} />
          ) : null}
        </div> */}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column - Earnings and Activity */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Earnings Summary Cards */}
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {/* Total Earnings */}
              <div className="rounded-xl p-2 sm:p-4 border border-subtle-border">
                <div className="flex items-center justify-between mb-1 sm:mb-2">
                  <p className="text-2xs sm:text-xs text-tertiary-text font-medium uppercase tracking-wide">
                    Total earnings
                  </p>
                </div>
                {earningsSummaryLoading ? (
                  <Skeleton className="h-5 sm:h-7 w-20 sm:w-28 bg-tertiary-bg" />
                ) : (
                  <p className="text-base sm:text-2xl font-bold text-red">
                    ${formatUsdAmount(totalEarnings)}
                  </p>
                )}
              </div>

              {/* Campaign Earnings */}
              <div className="rounded-xl p-2 sm:p-4 border border-subtle-border">
                <p className="text-2xs sm:text-xs text-tertiary-text font-medium uppercase tracking-wide mb-1 sm:mb-2">
                  Campaigns
                </p>
                {earningsSummaryLoading ? (
                  <Skeleton className="h-4 sm:h-6 w-16 sm:w-20 bg-tertiary-bg" />
                ) : (
                  <p className="text-sm sm:text-xl font-bold text-primary-text">
                    ${formatUsdAmount(campaignEarnings)}
                  </p>
                )}
              </div>

              {/* Referral Rewards */}
              <div className="rounded-xl p-2 sm:p-4 border border-subtle-border">
                <p className="text-2xs sm:text-xs text-tertiary-text font-medium uppercase tracking-wide mb-1 sm:mb-2">
                  Referrals
                </p>
                {earningsSummaryLoading ? (
                  <Skeleton className="h-4 sm:h-6 w-16 sm:w-20 bg-tertiary-bg" />
                ) : (
                  <p className="text-sm sm:text-xl font-bold text-primary-text">
                    ${formatUsdAmount(referralTotalLifetime)}
                  </p>
                )}
              </div>

              {/* DOPE Points */}
              <div className="rounded-xl p-2 sm:p-4 border border-subtle-border">
                <div className="flex items-center gap-1 mb-1 sm:mb-2">
                  <p className="text-2xs sm:text-xs text-tertiary-text font-medium uppercase tracking-wide">
                    DOPE
                  </p>
                  <Gem className="w-3 h-3 text-tertiary-text" />
                </div>
                <p className="text-sm sm:text-xl font-bold text-primary-text">
                  {formatNumber(user?.total_points ?? 0)}
                </p>
              </div>
            </div>

            {/* Activity Feed with Tabs */}
            <div className="p-0 sm:p-2">
              <Tabs defaultValue="all" className="w-full">
                <div
                  ref={tabsRef}
                  className={`flex justify-start mb-4 transition-all ${isScrolled
                      ? "sticky top-[var(--app-sticky-top)] z-30 backdrop-blur-sm border-b border-subtle-border pb-3 pt-3 -mx-4 px-4 sm:-mx-2 sm:px-2"
                      : "relative"
                    }`}
                >
                  <TabsList className="bg-transparent border-b border-subtle-border rounded-none p-0 h-auto w-full sm:w-auto">
                    <TabsTrigger
                      value="all"
                      className="data-[state=active]:border-b-2 data-[state=active]:border-red rounded-none px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-initial"
                    >
                      All
                    </TabsTrigger>
                    <TabsTrigger
                      value="campaigns"
                      className="data-[state=active]:border-b-2 data-[state=active]:border-red rounded-none px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-initial"
                    >
                      Campaign earnings
                    </TabsTrigger>
                    <TabsTrigger
                      value="referrals"
                      className="data-[state=active]:border-b-2 data-[state=active]:border-red rounded-none px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-initial"
                    >
                      Referral earnings
                    </TabsTrigger>
                    <TabsTrigger
                      value="dope"
                      className="data-[state=active]:border-b-2 data-[state=active]:border-red rounded-none px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-initial"
                    >
                      DOPE points
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="all" className="mt-0">
                  <div className="max-h-[calc(100vh-400px)] lg:max-h-[calc(100vh-400px)] overflow-y-auto">
                    <TransactionList
                      transactions={allTransactions}
                      loading={transactionHistoryLoading}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="campaigns" className="mt-0">
                  <div className="max-h-[calc(100vh-400px)] lg:max-h-[calc(100vh-400px)] overflow-y-auto">
                    <TransactionList
                      transactions={campaignTransactions}
                      loading={false}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="referrals" className="mt-0">
                  <div className="max-h-[calc(100vh-400px)] lg:max-h-[calc(100vh-400px)] overflow-y-auto">
                    <TransactionList
                      transactions={referralTransactions}
                      loading={false}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="dope" className="mt-0">
                  <div className="max-h-[calc(100vh-400px)] overflow-y-auto">
                    {pointsHistoryLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin text-tertiary-text" />
                      </div>
                    ) : pointsHistory.length === 0 ? (
                      <div className="py-8 text-center text-sm text-tertiary-text">
                        No DOPE points earned yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-subtle-border">
                        {pointsHistory.map((entry, i) => (
                          <div key={i} className="flex items-center justify-between px-1 py-3">
                            <div className="flex items-center gap-2">
                              <Gem className="w-4 h-4 text-tertiary-text flex-shrink-0" />
                              <div>
                                <p className="text-sm text-primary-text">{entry.label}</p>
                                {entry.referral_used_by && (
                                  <p className="text-xs text-tertiary-text">@{entry.referral_used_by}</p>
                                )}
                                {entry.created_at && (
                                  <p className="text-xs text-tertiary-text">
                                    {new Date(entry.created_at).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            </div>
                            <p className="text-sm font-semibold text-primary-text whitespace-nowrap">
                              +{formatNumber(entry.points)} DOPE
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Right Column - Profile Completion & Referral */}
          <div className="lg:col-span-1 pb-4 space-y-4 sm:space-y-6 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto rounded-xl border border-subtle-border">
            {/* Profile Completion */}
            <div className="p-3 sm:p-4 ">
              {/* Title with icon */}
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <UserPlus className="w-4 h-4 text-tertiary-text" />
                <h3 className="text-sm font-medium text-tertiary-text">
                  Complete your profile
                </h3>
              </div>

              {/* Completion percentage bar */}
              <div className="mb-3 sm:mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-red font-medium">
                    {completionPercentage.toFixed(0)}% Completed
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden bg-tertiary-bg">
                  <div
                    className="h-full bg-red transition-all"
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
              </div>

              {/* Tasks List */}
              <div className="space-y-0">
                {profileCompletionItems.map((item, idx) => (
                  <div key={idx}>
                    {item.completed ? (
                      <div className="flex items-center justify-between py-2.5 sm:py-3">
                        {/* Left: Number badge and text */}
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-xs font-medium bg-green-bg text-green flex-shrink-0">
                            {idx + 1}
                          </div>
                          <span className="text-xs sm:text-sm text-green truncate">
                            {item.label}
                          </span>
                        </div>

                        {/* Right: Status icon - Green circle with white checkmark */}
                        <div className="w-5 h-5 rounded-full bg-green flex items-center justify-center flex-shrink-0 ml-2">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={item.action}
                        className="w-full flex items-center justify-between py-2.5 sm:py-3 hover:opacity-80 transition-opacity cursor-pointer"
                      // disabled={
                      //   isProcessing &&
                      //   item.label === "Alert bot added to Telegram"
                      // }
                      >
                        {/* Left: Number badge and text */}
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-xs font-medium bg-red-bg text-red flex-shrink-0">
                            {idx + 1}
                          </div>
                          <span className="text-xs sm:text-sm text-primary-text truncate">
                            {item.label}
                          </span>
                        </div>

                        {/* Right: Status icon */}
                        <ExternalLink className="w-4 h-4 text-red flex-shrink-0 ml-2" />
                      </button>
                    )}
                    {/* Separator line */}
                    {idx < profileCompletionItems.length - 1 && (
                      <div className="h-px bg-subtle-border" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Account Settings */}
            <div className="border-t border-subtle-border p-3 sm:p-4">
              <div className="flex items-center gap-2 mb-3">
                <Link2 className="w-4 h-4 text-tertiary-text" />
                <h3 className="text-sm font-medium text-tertiary-text">
                  Linked accounts
                </h3>
              </div>
              <button
                onClick={() => setShowSettings(true)}
                className="w-full flex items-center justify-between py-2.5 px-3 rounded-lg border border-subtle-border hover:border-primary-border transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-secondary-text" />
                  <span className="text-xs sm:text-sm text-primary-text">
                    Manage connected accounts
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-tertiary-text group-hover:text-primary-text transition-colors" />
              </button>
            </div>

            {/* Referral Program */}
            <div className="rounded-xl p-3 sm:p-4 border border-subtle-border bg-red-bg m-2">
              <div className=" rounded-lg mb-3 sm:mb-4">
                <p className="text-sm text-primary-text leading-relaxed">
                  Rewards unlock when invited creators win or create campaigns.
                  Invite creators.
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={referralUrl || "Generate your referral link"}
                    className="flex-1 bg-secondary-bg border border-subtle-border rounded-md px-2 sm:px-3 py-2 text-xs sm:text-sm text-primary-text truncate"
                  />
                  <Button
                    onClick={copyReferralLink}
                    className="bg-red hover:bg-red/90 flex-shrink-0"
                    disabled={!referralUrl}
                  >
                    {isReferralCopied ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showSettings && (
        <DopamynSettings
          mode="overlay"
          defaultTab="profile"
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

function XVerificationIndicator({
  isVerified,
}: {
  isVerified?: boolean;
}) {
  const label = isVerified ? "X Verified" : "X Not Verified";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-opacity hover:opacity-90"
    >
      {isVerified ? (
        <XVerifiedIcon className="h-4 w-4" />
      ) : (
        <AlertCircle className="h-4 w-4 text-red" />
      )}
    </button>
  );
}

function XVerifiedIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="10" fill="#1D9BF0" />
      <path
        d="M10.4 15.4 7.9 12.9l-1.1 1.1 3.6 3.6 6.8-6.8-1.1-1.1-5.7 5.7Z"
        fill="white"
      />
    </svg>
  );
}

// Transaction List Component with Date Grouping
function TransactionList({
  transactions,
  loading,
}: {
  transactions: TransactionEntry[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-red" />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-tertiary-text">
        No transactions yet
      </div>
    );
  }

  // Helper function for date formatting
  function getOrdinalSuffix(day: number): string {
    if (day > 3 && day < 21) return "th";
    switch (day % 10) {
      case 1:
        return "st";
      case 2:
        return "nd";
      case 3:
        return "rd";
      default:
        return "th";
    }
  }

  // Group transactions by date
  const groupedTransactions = transactions.reduce((acc, tx) => {
    try {
      const date = new Date(tx.created_at);
      // Format as "12th Nov" style
      const day = date.getDate();
      const month = format(date, "MMM");
      const dateKey = `${day}${getOrdinalSuffix(day)} ${month}`;
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(tx);
      return acc;
    } catch {
      const dateKey = "Recent";
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(tx);
      return acc;
    }
  }, {} as Record<string, TransactionEntry[]>);

  return (
    <div className="space-y-3 sm:space-y-4">
      {Object.entries(groupedTransactions).map(([dateKey, txs]) => (
        <div key={dateKey}>
          <h4 className="text-xs font-semibold text-tertiary-text mb-1.5 sm:mb-1 px-0 sm:px-0">
            {dateKey}:
          </h4>
          <div className="space-y-0">
            {txs.map((tx) => (
              <TransactionItem key={tx.id} transaction={tx} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Transaction Item Component
function TransactionItem({ transaction }: { transaction: TransactionEntry }) {
  // Format wallet address for display
  const formatWalletAddress = (hash?: string) => {
    if (!hash) return "";
    return `${hash.substring(0, 6)}...${hash.substring(hash.length - 4)}`;
  };

  // Parse description to extract and highlight name/campaign
  const parseDescription = (description: string, type: string) => {
    if (type === "referral_bonus") {
      // For referrals: Extract the person's name/username
      // Pattern: "@username – Quest Title" or "username just joined" or "@username"
      let name = "";

      // Try to extract name from patterns
      const atMatch = description.match(/@(\w+)/);
      if (atMatch) {
        name = atMatch[1];
      } else {
        // Try to extract first word before "just joined" or "–"
        const joinMatch = description.match(/(\w+)\s+(just joined|–)/i);
        if (joinMatch) {
          name = joinMatch[1];
        } else {
          // Fallback: use first word if it doesn't start with "You"
          const words = description.split(" ");
          if (words.length > 0 && !words[0].toLowerCase().includes("you")) {
            name = words[0].replace(/^@/, ""); // Remove @ if present
          }
        }
      }

      if (name) {
        return (
          <>
            <span className="text-primary-text">Referral Bonus from</span>
            <span className="text-blue">{name}</span>
          </>
        );
      }

      // Fallback if we can't extract name
      return <span className="text-primary-text">{description}</span>;
    } else if (type === "quest_earning") {
      // For campaigns: Extract the campaign/quest name
      // Pattern: "Quest Title" or "You earned a reward from Quest Title"
      let campaignName = "";

      // Try to extract campaign name after "from" or "reward from"
      const fromMatch = description.match(/(?:reward from|from)\s+(.+)/i);
      if (fromMatch) {
        campaignName = fromMatch[1].trim();
      } else {
        // If description doesn't start with "You", assume it's the quest title
        if (!description.toLowerCase().startsWith("you")) {
          campaignName = description.trim();
        } else {
          // Fallback: use the description as-is
          campaignName = description.trim();
        }
      }

      if (campaignName) {
        return (
          <>
            <span className="text-primary-text">You earned a reward from </span>
            <span className="text-blue">{campaignName}</span>
          </>
        );
      }

      // Fallback
      return <span className="text-primary-text">{description}</span>;
    }

    return <span className="text-primary-text">{description}</span>;
  };

  // Get icon based on transaction type
  const getTransactionIcon = () => {
    if (transaction.type === "quest_earning") {
      // Campaign icon: Target with checkmark in circle
      return (
        <div className="w-5 h-5 rounded-full  flex items-center justify-center shrink-0">
          <RadioTower className="w-3 h-3 text-tertiary-text" />
        </div>
      );
    }
    if (transaction.type === "referral_bonus") {
      // Referral icon: UserPlus (person with plus sign)
      return (
        <div className="w-5 h-5 flex items-center justify-center shrink-0 text-tertiary-text">
          <UserPlus className="w-4 h-4 text-tertiary-text" />
        </div>
      );
    }
    // Default icon
    return (
      <div className="w-5 h-5 rounded-full  flex items-center justify-center shrink-0">
        <Check className="w-3 h-3 text-tertiary-text" />
      </div>
    );
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 py-3 sm:py-4 border-b-[0.5px] border-neutral-border">
      {/* Top row: Icon + Description */}
      <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">
        {/* Icon */}
        <div className="flex-shrink-0 mt-0.5 sm:mt-0">
          {getTransactionIcon()}
        </div>

        {/* Description */}
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm text-primary-text break-words">
            {parseDescription(transaction.description, transaction.type)}
          </p>
        </div>
      </div>

      {/* Bottom row on mobile, right side on desktop: Amount + Wallet */}
      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0 ml-5 sm:ml-0">
        {/* Amount with circular icon */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-xs sm:text-sm font-medium text-primary-text whitespace-nowrap">
            +${formatUsdAmount(transaction.amount)}
          </span>
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <img
              src={chainIcon(transaction.chain)}
              alt={transaction.chain}
              className="w-2.5 h-2.5 sm:w-3 sm:h-3"
              onError={(e) => {
                // Fallback if image fails
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        </div>

        {/* Wallet address with external link */}
        {transaction.tx_hash && (
          <div className="flex items-center gap-1 shrink-0">
            <a
              href={getTransactionUrl(transaction.chain, transaction.tx_hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue underline hover:text-blue whitespace-nowrap"
            >
              {formatWalletAddress(transaction.tx_hash)}
            </a>
            <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue flex-shrink-0" />
          </div>
        )}
      </div>
    </div>
  );
}
