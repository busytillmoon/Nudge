"use client";

import TweetHoverLink from "@/components/TweetHoverLink";
import ProfileHoverLink from "@/components/ProfileHoverLink";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { QuestDetails, Quest, QuestTask, UserType } from "@/lib/types";
import { getTransactionUrl } from "@/lib/utils";
import {
  Trophy,
  AlertTriangle,
  RefreshCcw,
  RotateCcw,
  ArrowUpRight,
  Pencil,
  Eye,
} from "@/components/icons";
import { useIsMobile } from "@/hooks/use-mobile";
import React, { useState, useCallback, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { getRequiredWalletForChain } from "@/lib/helper";
import { useRouter } from "next/navigation";
import { useWalletDialog } from "@/contexts/WalletDialogContext";
import QuestContentLab from "@/features/campaign/components/quest-content-lab";
import CustomTaskSubmissionModal from "@/features/campaign/components/custom-task-submission-modal";
import { CampaignUserPreviewModal } from "@/features/campaign/create/components/campaign-user-preview-modal";
import { CelebrationModal } from "@/features/campaign/components/modal/celebration-modal";
import { AlertCircle, CheckCircle2, Loader2 } from "@/components/icons";
import { XIcon } from "@/public/icons/XIcon";
import { APP_URL, ENABLE_AI_CONTENT_LAB } from "@/lib/constants";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { TgIcon } from "@/public/icons/TgIcon";
import * as XFollowTask from "@/features/task/domain/follow-task";
import { useTaskVerification } from "./hooks/useTaskVerification";
import { useContentLab } from "./hooks/useContentLab";
import { useCustomTask } from "./hooks/useCustomTask";

interface QuestDetailsTabProps {
  quest: QuestDetails;
  isUserEligible: (quest: Quest | QuestDetails) => boolean;
  getEligibilityReason: (quest: Quest | QuestDetails) => string[] | null;
  handleTaskStart: (taskId: string) => void;
  createTaskOnly?: (taskId: string) => Promise<void>;
  user?: UserType | null;
  questId: string;
  onQuestUpdate?: () => Promise<void>;
  onTaskStatusUpdate?: (updatedTasks: QuestTask[]) => void;
  login?: () => void;
  hasAta?: boolean | null;
}

// Helper function to check if quest is eligible for starting tasks
const isQuestEligibleForTasks = (quest: Quest | QuestDetails) => {
  // Check if quest is active
  if (quest.status !== "active") return false;

  // Check if quest has ended
  const now = new Date();
  const nowISO = now.toISOString().slice(0, 19);
  if (quest.end_date < nowISO) return false;

  // Check if quest is full
  if (quest.total_claimed && quest.total_users_to_reward) {
    if (quest.total_claimed >= quest.total_users_to_reward) return false;
  }

  return true;
};

// Helper function to check if quest has started
const hasQuestStarted = (startDate?: string) => {
  if (!startDate) return false;
  const offset = new Date().getTimezoneOffset();
  const now = new Date().getTime() + offset * 60 * 1000;
  const start = new Date(startDate).getTime();
  return now >= start;
};

/** Truncates text to 75 words with a Read more / Read less toggle */
function TruncatedDescription({
  text,
  disabled,
}: {
  text: string;
  disabled?: boolean;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const isLong = text.length > 75;
  const displayed = isLong && !expanded ? text.slice(0, 75) : text;

  return (
    <div
      className={`leading-relaxed ${disabled ? "text-disabled-text" : "text-secondary-text"
        } whitespace-pre-wrap break-words`}
    >
      {displayed}
      {isLong && !expanded && "... "}
      {isLong && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="ml-1 text-xs font-medium text-primary underline-offset-2 hover:underline focus:outline-none"
        >
          {expanded ? "Read less" : "Read more"}
        </button>
      )}
    </div>
  );
}

export function QuestDetailsTab({
  quest,
  isUserEligible,
  getEligibilityReason,
  handleTaskStart,
  createTaskOnly,
  user,
  questId,
  onQuestUpdate,
  onTaskStatusUpdate,
  login,
  hasAta,
}: QuestDetailsTabProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { openWalletDialog } = useWalletDialog();
  const { toast } = useToast();
  const {
    isAuthenticated,
    login: twitterLogin,
    isProcessing,
    getTwitterHandle,
  } = useTwitterDatabaseSync();
  const [participantPreviewOpen, setParticipantPreviewOpen] = useState<boolean>(false);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);

  const {
    job,
    isDistributing,
    optimisticUnderReview,
    setOptimisticUnderReview,
    verifyingTaskIds,
    underReviewTimers,
    setUnderReviewTimers,
    timerCountdowns,
    lastVerificationResponse,
    showCelebrationModal,
    setShowCelebrationModal,
    rewardStatus,
    handleTaskVerification,
    handleRetryVerification,
    handleRaffleDistribution,
  } = useTaskVerification({ quest, questId, isUserEligible, getEligibilityReason, user, onQuestUpdate, onTaskStatusUpdate });

  const {
    contentLabOpen,
    setContentLabOpen,
    selectedTaskForContentLab,
    setSelectedTaskForContentLab,
  } = useContentLab();

  const {
    customTaskModalOpen,
    setCustomTaskModalOpen,
    selectedCustomTask,
    setSelectedCustomTask,
    isSubmittingCustomTask,
    handleCustomTaskSubmit,
  } = useCustomTask({ quest, questId, user, onQuestUpdate, onTaskStatusUpdate, setOptimisticUnderReview });

  const handleRefreshProfile = useCallback(async () => {
    if (isRefreshingProfile) return;

    setIsRefreshingProfile(true);
    try {
      const token = await getClerkToken();
      if (!token) throw new Error("No auth token");

      const response = await fetch("/api/auth/refresh-profile", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      await onQuestUpdate?.();
      toast({
        title: "Profile refreshed",
        description: "Your X profile details have been updated. Retry verification if needed.",
      });
    } catch {
      toast({
        title: "Refresh failed",
        description: "Could not refresh profile details. Try again shortly.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshingProfile(false);
    }
  }, [isRefreshingProfile, onQuestUpdate, toast]);

  const shouldShowEligibilityRefresh = useCallback((reasons: string[]) => {
    return reasons.some((reason) => {
      const normalized = reason.toLowerCase();
      return (
        normalized.includes("account must be verified") ||
        normalized.includes("verified account")
      );
    });
  }, []);

  // Approximate per-user reward (same logic as the inline Earned $X chip)
  const rewardAmountUsd = React.useMemo(() => {
    const tasks = quest.tasks || [];
    const taskWithTokens = tasks.find(
      (t) => t.user_tokens_earned && t.user_tokens_earned > 0,
    );
    const responseTokens =
      (lastVerificationResponse as any)?.user_tokens_earned || 0;
    const questLevelTokens = (quest as any)?.user_tokens_earned || 0;
    const actualTokensEarned =
      responseTokens > 0
        ? responseTokens
        : questLevelTokens > 0
          ? questLevelTokens
          : taskWithTokens?.user_tokens_earned || 0;

    const perUserReward =
      actualTokensEarned > 0
        ? actualTokensEarned / 1e6 // Convert from micro units to tokens/USDC-ish
        : quest.total_users_to_reward && quest.total_users_to_reward > 0
          ? quest.reward_pool / quest.total_users_to_reward
          : 0;

    return perUserReward;
  }, [quest, lastVerificationResponse]);

  // Helper to check if user has won a raffle
  const hasRaffleWin = React.useMemo(() => {
    if (!quest.is_raffle) return false;
    const responseTx = (lastVerificationResponse as any)?.user_tx_hash;
    const hasAnyTx =
      Boolean(responseTx) ||
      Boolean((quest as any)?.user_tx_hash) ||
      (Array.isArray(quest.tasks)
        ? quest.tasks.some((t) => !!t.user_tx_hash)
        : false);
    const taskWithTokens = quest.tasks?.find(
      (t) => t.user_tokens_earned && t.user_tokens_earned > 0,
    );
    const responseTokens =
      (lastVerificationResponse as any)?.user_tokens_earned || 0;
    const questLevelTokens = (quest as any)?.user_tokens_earned || 0;
    const actualTokensEarned =
      responseTokens > 0
        ? responseTokens
        : questLevelTokens > 0
          ? questLevelTokens
          : taskWithTokens?.user_tokens_earned || 0;
    return hasAnyTx || actualTokensEarned > 0;
  }, [quest, lastVerificationResponse]);

  // Helper to get raffle win transaction hash
  const raffleWinTxHash = React.useMemo(() => {
    if (!hasRaffleWin) return null;
    const responseTx = (lastVerificationResponse as any)?.user_tx_hash;
    return (
      responseTx ||
      (quest as any)?.user_tx_hash ||
      (Array.isArray(quest.tasks)
        ? quest.tasks.find((t) => !!t.user_tx_hash)?.user_tx_hash
        : undefined)
    );
  }, [hasRaffleWin, quest, lastVerificationResponse]);

  // Memoized per-quest derived values to avoid recomputation on every render
  const isQuestEligibleMemo = useMemo(() => isQuestEligibleForTasks(quest), [quest]);
  const requiredWalletMemo = useMemo(
    () => getRequiredWalletForChain(quest.chain || ""),
    [quest.chain],
  );
  const hasRequiredWalletMemo = useMemo(
    () => (requiredWalletMemo ? !!user?.[requiredWalletMemo] : true),
    [requiredWalletMemo, user],
  );

  const handleSharePayoutOnX = useCallback(async () => {
    if (!job || job.status !== "completed") return;

    const amount = rewardAmountUsd > 0 ? rewardAmountUsd.toFixed(2) : "0.00";
    const title =
      (quest as any)?.title || (quest as any)?.quest_title || "a campaign";

    const referralCode: string | undefined = user?.referral_code || undefined;
    let copiedImage = false;

    if (
      typeof window !== "undefined" &&
      "clipboard" in navigator &&
      (window as any).ClipboardItem
    ) {
      try {
        const origin = window.location.origin;
        const imageUrl = referralCode
          ? `${origin}/api/og?referral_code=${encodeURIComponent(referralCode)}`
          : `${origin}/api/og`;

        const res = await fetch(imageUrl);
        if (res.ok) {
          const blob = await res.blob();
          const data = new (window as any).ClipboardItem({
            [blob.type]: blob,
          });
          await (navigator as any).clipboard.write([data]);
          copiedImage = true;
          toast({
            title: "Image copied",
            description:
              "When 𝕏 opens, paste the image into your tweet before posting.",
          });
        }
      } catch (err) {
        console.warn("Failed to copy payout image to clipboard", err);
      }
    }

    if (!copiedImage) {
      toast({
        variant: "destructive",
        title: "Share on 𝕏",
        description:
          "We couldn't copy the image automatically. You can still post the tweet and add any image you like.",
      });
    }

    await new Promise((resolve) => setTimeout(resolve, 1200));

    const referralUrl = referralCode
      ? `${APP_URL}?referral_code=${encodeURIComponent(referralCode)}`
      : undefined;

    const tweetText = referralUrl
      ? `I just earned $${amount} from "${title}" on @dopamyn_fun \n\nJoin via my link and get rewards: ${referralUrl}`
      : `I just earned $${amount} from "${title}" on @dopamyn_fun `;

    const url = `https://x.com/intent/tweet?text=${encodeURIComponent(
      tweetText,
    )}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  }, [job, rewardAmountUsd, quest, user?.referral_code, toast]);

  // Handler for sharing raffle wins on 𝕏
  const handleShareRaffleWinOnX = useCallback(async () => {
    const amount = rewardAmountUsd > 0 ? rewardAmountUsd.toFixed(2) : "0.00";
    const title =
      (quest as any)?.title || (quest as any)?.quest_title || "a campaign";

    const referralCode: string | undefined = user?.referral_code || undefined;
    let copiedImage = false;

    if (
      typeof window !== "undefined" &&
      "clipboard" in navigator &&
      (window as any).ClipboardItem
    ) {
      try {
        const origin = window.location.origin;
        const imageUrl = referralCode
          ? `${origin}/api/og?referral_code=${encodeURIComponent(referralCode)}`
          : `${origin}/api/og`;

        const res = await fetch(imageUrl);
        if (res.ok) {
          const blob = await res.blob();
          const data = new (window as any).ClipboardItem({
            [blob.type]: blob,
          });
          await (navigator as any).clipboard.write([data]);
          copiedImage = true;
          toast({
            title: "Image copied",
            description:
              "When 𝕏 opens, paste the image into your tweet before posting.",
          });
        }
      } catch (err) {
        console.warn("Failed to copy payout image to clipboard", err);
      }
    }

    if (!copiedImage) {
      toast({
        variant: "destructive",
        title: "Share on 𝕏",
        description:
          "We couldn't copy the image automatically. You can still post the tweet and add any image you like.",
      });
    }

    await new Promise((resolve) => setTimeout(resolve, 1200));

    const referralUrl = referralCode
      ? `${APP_URL}?referral_code=${encodeURIComponent(referralCode)}`
      : undefined;

    const tweetText = referralUrl
      ? `I just earned $${amount} from "${title}" on @dopamyn_fun \n\nJoin via my link and get rewards: ${referralUrl}`
      : `I just earned $${amount} from "${title}" on @dopamyn_fun `;

    const url = `https://x.com/intent/tweet?text=${encodeURIComponent(
      tweetText,
    )}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  }, [rewardAmountUsd, quest, user?.referral_code, toast]);

  // Helper function to get the disabled reason label
  const getTaskDisabledReason = (task: QuestTask): string | null => {
    // If task is already completed, it's not disabled
    const effectiveStatus = optimisticUnderReview.has(task.task_id)
      ? "under_review"
      : task.user_status;
    if (effectiveStatus === "completed") {
      return null;
    }

    // Check if quest has ended
    const now = new Date();
    const nowISO = now.toISOString().slice(0, 19);
    if (quest.end_date < nowISO) {
      return "Campaign Ended";
    }

    // Check if quest is inactive
    if (quest.status !== "active") {
      return "Campaign Inactive";
    }

    // Check if quest is full
    if (
      quest.total_claimed &&
      quest.total_users_to_reward &&
      quest.total_claimed >= quest.total_users_to_reward
    ) {
      return "Campaign Full";
    }

    // Check if user is logged in
    if (!user) {
      return "Login Required";
    }

    // Check if user is eligible
    if (!isUserEligible(quest)) {
      return "Not Eligible";
    }

    // Check if user has required wallet (for non-raffle quests)
    if (!quest.is_raffle) {
      if (!hasRequiredWalletMemo) {
        const walletType = requiredWalletMemo === "evm_wallet" ? "EVM" : "Solana";
        return `Add ${walletType} Wallet`;
      }
    }

    // Check Solana ATA requirement
    if (quest.chain === "solana" && hasAta === false) {
      return "Add Wallet";
    }

    return null;
  };

  // Helper function to check if a task should be disabled
  const isTaskDisabled = (task: QuestTask) => {
    // If task is already completed, it's not disabled
    const effectiveStatus = optimisticUnderReview.has(task.task_id)
      ? "under_review"
      : task.user_status;
    if (effectiveStatus === "completed") {
      return false;
    }

    // Check if user is logged in
    if (!user) {
      return true;
    }

    // Check if user is eligible
    if (!isUserEligible(quest)) {
      return true;
    }

    // Check if quest is eligible for tasks (not ended, not full, active)
    if (!isQuestEligibleMemo) {
      return true;
    }

    // Check if user has required wallet (for non-raffle quests)
    if (!quest.is_raffle && !hasRequiredWalletMemo) {
      return true;
    }

    // Check Solana ATA requirement
    if (quest.chain === "solana" && hasAta === false) {
      return true;
    }

    return false;
  };

  // Function to get task action button - only shows when all conditions are met
  // If any condition fails, return null (blockers shown at bottom instead)
  const getTaskActionButton = (task: QuestTask) => {
    // Only show action buttons for todo, rejected, pending, or tasks without user_status
    const effectiveStatus = optimisticUnderReview.has(task.task_id)
      ? "under_review"
      : task.user_status;

    if (
      effectiveStatus !== "todo" &&
      effectiveStatus !== "rejected" &&
      effectiveStatus !== "pending" &&
      effectiveStatus
    ) {
      return null;
    }

    // Check if user is logged in - if not, don't show button (login CTA at bottom)
    if (!user) {
      return null;
    }

    // Check if user is eligible - if not, don't show button (eligibility message at bottom)
    if (!isUserEligible(quest)) {
      return null;
    }

    // Check if quest is eligible for tasks - if not, don't show button (quest status at bottom)
    if (!isQuestEligibleMemo) {
      return null;
    }

    // Check if user has required wallet - if not, don't show button (add wallet CTA at bottom)
    if (!hasRequiredWalletMemo) {
      return null;
    }

    // Check Telegram linking requirement for join_telegram_group tasks
    const needsTelegram = (task.task_type as any) === "join_telegram_group";
    const hasTelegram = !!user?.tg_username;
    const isTelegramTaskBlocked = needsTelegram && !hasTelegram;

    // If Telegram task is blocked, show Connect TG Bot button instead
    if (isTelegramTaskBlocked) {
      const handleConnectTG = async () => {
        if (!isAuthenticated) {
          toast({
            title: "Login Required",
            description: "Please login with 𝕏 to connect Telegram bot",
            duration: 3000,
          });
          if (login) {
            login();
          } else if (twitterLogin) {
            twitterLogin();
          }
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
            description:
              "Failed to prepare secure connection. Please try again.",
            duration: 3000,
          });
        }
      };

      return (
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={handleConnectTG}
            disabled={isProcessing}
            className="inline-flex items-center justify-center gap-2 rounded-sm font-medium text-xs px-3 py-2 bg-primary-bg text-primary-text border-primary-border border-2 hover:bg-secondary-bg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <TgIcon width={14} height={14} color="var(--primary-text)" />
                <span>Connect TG Bot</span>
              </>
            )}
          </button>
          <div className="text-xs text-red text-right max-w-[200px]">
            You need to connect to dopamyn bot to participate in this task
          </div>
        </div>
      );
    }

    // All conditions met - show start/retry button
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          className={`inline-flex items-center justify-center gap-1 rounded-sm font-medium text-xs transition-all duration-200 hover:scale-105 ${isMobile ? "px-2 py-2" : "px-2 py-1 gap-1"
            } cursor-pointer ${effectiveStatus === "rejected"
              ? "bg-primary-bg text-primary-text hover:bg-secondary-bg"
              : "bg-transparent sm:bg-primary-bg hover:bg-secondary-bg text-primary-text"
            }`}
          onClick={(e) => {
            e.stopPropagation();
            const isCustomTask = (task.task_type as any) === "custom";

            if (isCustomTask) {
              if (createTaskOnly) {
                void createTaskOnly(task.task_id).catch((error: unknown) => {
                  const message =
                    error instanceof Error
                      ? error.message
                      : "Unable to start custom task. Please try again.";
                  console.error("Error creating custom task:", error);
                  toast({
                    title: "Submission failed",
                    description: message,
                    variant: "destructive",
                  });
                });
              }

              setSelectedCustomTask(task);
              setCustomTaskModalOpen(true);
              return;
            }

            // For tweet, reply, quote_tweet, and reply_or_quote tasks, check if AI Content Lab is enabled
            // Note: join_telegram_group tasks don't use Content Lab
            const isContentLabTask =
              task.task_type === "tweet" ||
              task.task_type === "reply" ||
              task.task_type === "quote_tweet" ||
              task.task_type === "reply_or_quote";

            // Telegram tasks don't use Content Lab
            if ((task.task_type as any) === "join_telegram_group") {
              // For Telegram tasks, just start the task directly
              handleTaskStart(task.task_id);
              setOptimisticUnderReview((prev) => {
                const next = new Set(prev);
                next.add(task.task_id);
                return next;
              });
              return;
            }

            if (isContentLabTask && ENABLE_AI_CONTENT_LAB) {
              // AI Content Lab is enabled - open content lab
              setSelectedTaskForContentLab(task);
              setContentLabOpen(true);
              return;
            }

            // For all tasks (including tweet/reply/quote_tweet when AI is disabled),
            // use the original flow that directly redirects to X
            // handleTaskStart will create the task and open the Twitter URL
            handleTaskStart(task.task_id);

            // Optimistically mark under_review
            setOptimisticUnderReview((prev) => {
              const next = new Set(prev);
              next.add(task.task_id);
              return next;
            });

            // Set up timer for automatic verification (2 min for follow tasks, 30 sec for others)
            const verificationDelay = 30000;
            const timer = setTimeout(() => {
              handleTaskVerification(task.task_id);
            }, verificationDelay);

            // Store the timer reference
            setUnderReviewTimers((prev) => ({
              ...prev,
              [task.task_id]: timer,
            }));
          }}
        >
          {!isMobile && (
            <span>
              {effectiveStatus === "rejected"
                ? "Retry"
                : (task.task_type as any) === "join_telegram_group"
                  ? "Join TG"
                  : (task.task_type as any) === "custom"
                    ? "Proceed"
                    : task.task_type === "tweet"
                      ? "Tweet"
                      : task.task_type === "follow"
                        ? "Follow"
                        : task.task_type === "reply"
                          ? "Reply"
                          : task.task_type === "quote_tweet"
                            ? "Quote"
                            : task.task_type === "reply_or_quote"
                              ? "Reply or Quote"
                              : "Retweet"}
            </span>
          )}
          {/* Arrow icon pointing diagonally up-right */}
          <ArrowUpRight className="w-4 h-4 text-primary-text" />
        </button>
      </div>
    );
  };
  const isQuestManager =
    quest.creator_x_handle === user?.x_handle || Boolean(user?.is_admin);

  // Get eligibility info - now unified through isUserEligible and getEligibilityReason
  const userProgress = quest.user_progress;

  // Function to generate bottom content (reused for desktop and mobile)
  const getBottomContent = () => {
    // Calculate common values
    const now = new Date();
    const nowISO = now.toISOString().slice(0, 19);
    const questEnded = quest.end_date < nowISO;
    const questInactive = quest.status !== "active";
    const questFull =
      quest.status === "active" &&
      quest.total_claimed &&
      quest.total_users_to_reward &&
      quest.total_claimed >= quest.total_users_to_reward;

    const responseTx = (lastVerificationResponse as any)?.user_tx_hash;
    const hasAnyTx =
      Boolean(responseTx) ||
      Boolean((quest as any)?.user_tx_hash) ||
      (Array.isArray(quest.tasks)
        ? quest.tasks.some((t) => !!t.user_tx_hash)
        : false);
    const firstTxHash =
      responseTx ||
      (quest as any)?.user_tx_hash ||
      (Array.isArray(quest.tasks)
        ? quest.tasks.find((t) => !!t.user_tx_hash)?.user_tx_hash
        : undefined);

    const requiredWallet = getRequiredWalletForChain(quest.chain || "");
    const hasRequiredWallet = requiredWallet ? !!user?.[requiredWallet] : true;

    const allTasksCompleted =
      quest.user_progress?.all_tasks_completed ||
      lastVerificationResponse?.all_tasks_completed ||
      ((quest.tasks || []).some((t) => t.user_status === "missingATA") &&
        hasAta === true);

    // Calculate task completion count
    const totalTasks = quest.tasks?.length || 0;
    const completedTasks =
      quest.tasks?.filter((t) => t.user_status === "completed").length || 0;

    // Get wallet address and format it
    const getWalletAddress = () => {
      if (!user) return null;
      const walletAddr =
        requiredWallet === "evm_wallet"
          ? user.evm_wallet
          : requiredWallet === "solana_wallet"
            ? user.solana_wallet
            : null;
      if (!walletAddr) return null;
      // Format: 0x...dsn (first 4 chars + ... + last 3 chars)
      if (walletAddr.length > 7) {
        return `${walletAddr.slice(0, 4)}...${walletAddr.slice(-3)}`;
      }
      return walletAddr;
    };

    const walletAddress = getWalletAddress();

    // Helper component for left side info
    const LeftSideInfo = () => (
      <div className="flex flex-col flex-1">
        <div className="text-lg font-semibold text-primary-text">
          {completedTasks}/{totalTasks} Tasks
        </div>

        <div className="text-sm text-tertiary-text mt-1">
          Wallet: {walletAddress || "Not Connected"}
        </div>
      </div>
    );

    // Reusable wrapper component for consistent bottom content styling
    const BottomContentWrapper = ({
      children,
    }: {
      children: React.ReactNode;
    }) => (
      <div className="md:border md:border-neutral-border md:rounded-xl md:py-4 md:px-5">
        <div className="pb-6 md:pb-0">{children}</div>
      </div>
    );

    // Priority 1: Earned (highest priority) - "You won"
    if (hasAnyTx) {
      return (
        <BottomContentWrapper>
          <div className="flex items-center justify-between">
            <LeftSideInfo />
            <div className="flex flex-col items-end ml-4">
              <div className="text-lg font-semibold text-green-text">
                You won
              </div>
              <div
                className="text-lg text-primary-text mt-1 flex items-center gap-1 font-bold cursor-pointer hover:opacity-80 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  const hash = firstTxHash || "";
                  const transactionUrl = getTransactionUrl(
                    quest.chain || "",
                    hash,
                  );
                  window.open(transactionUrl, "_blank");
                }}
              >
                ${rewardAmountUsd.toFixed(2)}{" "}
                <img src="/usdc.svg" alt="USDC" className="w-4 h-4" /> USDC
                <ArrowUpRight className="w-4 h-4 ml-1" />
              </div>
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 2: Quest Ended
    if (questEnded) {
      return (
        <BottomContentWrapper>
          <div className="flex flex-col">
            <div className="text-xl font-bold text-primary-text mb-1">
              Campaign Ended
            </div>
            <div className="text-sm text-tertiary-text">
              This campaign has ended. Try another one!
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 3: Login
    if (!user) {
      const taskCount = quest.tasks?.length || 0;
      const estimatedMinutes = taskCount; // Rough estimate: 2 min per task
      return (
        <BottomContentWrapper>
          <div className="flex items-center justify-between">
            <div className="flex flex-col flex-1">
              <div className="text-lg font-semibold text-primary-text">
                {taskCount > 0 ? (
                  <>
                    Task ~{" "}
                    <span className="text-tertiary-text text-sm">
                      {estimatedMinutes} min
                    </span>
                  </>
                ) : (
                  "Tasks"
                )}
              </div>
              <div className="text-sm text-tertiary-text mt-1">
                Sign in to complete tasks and earn rewards
              </div>
            </div>
            <Button onClick={() => login?.()}>
              Login
            </Button>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 4: Quest inactive / full
    if (questInactive) {
      return (
        <BottomContentWrapper>
          <div className="flex flex-col">
            <div className="text-xl font-bold text-primary-text mb-1">
              Campaign Inactive
            </div>
            <div className="text-sm text-tertiary-text">
              This campaign is currently inactive.
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    if (questFull) {
      return (
        <BottomContentWrapper>
          <div className="flex flex-col">
            <div className="text-xl font-bold text-primary-text mb-1">
              Campaign Full
            </div>
            <div className="text-sm text-tertiary-text">
              This campaign has reached its maximum participants.
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 5: Check eligibility (including backend messages, even for creators)
    // First check if backend provides eligibility information
    // This check happens BEFORE isUserEligible so it works even for creators
    const backendEligibilityMessage = userProgress?.eligibility_message;
    const backendIsEligible = userProgress?.is_eligible;

    // Show backend eligibility message if it exists and user is not explicitly marked as eligible
    // This ensures creators can see eligibility messages too (when backend provides them)
    if (backendEligibilityMessage && backendIsEligible !== true) {
      // Parse the message - check if it contains semicolons (multiple requirements)
      // or if it starts with "Eligibility requirements not met:" and split by semicolons
      let requirements: string[] = [];
      if (backendEligibilityMessage.includes(";")) {
        // Split by semicolons and clean up each requirement
        requirements = backendEligibilityMessage
          .split(";")
          .map((req) => req.trim())
          .filter((req) => req.length > 0);

        // Remove "Eligibility requirements not met:" prefix if present
        if (
          requirements[0]
            ?.toLowerCase()
            .includes("eligibility requirements not met")
        ) {
          requirements[0] = requirements[0]
            .replace(/^Eligibility requirements not met:\s*/i, "")
            .trim();
        }
      } else {
        // Single requirement, check if it has the prefix
        const cleaned = backendEligibilityMessage.replace(
          /^Eligibility requirements not met:\s*/i,
          "",
        );
        requirements = cleaned ? [cleaned] : [];
      }

      return (
        <BottomContentWrapper>
          <div className="flex items-start gap-3">
            {/* Red warning icon */}
            <AlertTriangle className="w-5 h-5 text-red flex-shrink-0 mt-0.5" />
            <div className="flex flex-col flex-1">
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="text-base font-bold text-red">Not Eligible</div>
                {shouldShowEligibilityRefresh(requirements) ? (
                  <button
                    type="button"
                    onClick={handleRefreshProfile}
                    disabled={isRefreshingProfile}
                    className="inline-flex items-center gap-1.5 text-xs text-red transition-colors hover:text-red disabled:cursor-not-allowed disabled:opacity-50"
                    title="Refresh your stats from X"
                  >
                    <RefreshCcw
                      className={`h-3.5 w-3.5 ${isRefreshingProfile ? "animate-spin" : ""}`}
                    />
                    <span>
                      {isRefreshingProfile ? "Refreshing…" : "Refresh profile"}
                    </span>
                  </button>
                ) : null}
              </div>
              {/* Detail text */}
              <div className="text-sm text-primary-text">
                {requirements.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1">
                    {requirements.map((requirement, index) => (
                      <li key={index}>{requirement}</li>
                    ))}
                  </ul>
                ) : (
                  backendEligibilityMessage
                )}
              </div>
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 5b: Not eligible (client-side checks or when backend doesn't provide message)
    if (!isUserEligible(quest)) {
      // Priority 2: Fall back to getEligibilityReason (which also prioritizes backend message)
      const eligibilityReason = getEligibilityReason(quest);
      if (eligibilityReason) {
        return (
          <BottomContentWrapper>
            <div className="flex items-start gap-3">
              {/* Red warning icon */}
              <AlertTriangle className="w-5 h-5 text-red flex-shrink-0 mt-0.5" />
              <div className="flex flex-col flex-1">
                <div className="mb-1 flex items-center justify-between gap-3">
                  <div className="text-base font-bold text-red">Not Eligible</div>
                  {shouldShowEligibilityRefresh(eligibilityReason) ? (
                    <button
                      type="button"
                      onClick={handleRefreshProfile}
                      disabled={isRefreshingProfile}
                      className="inline-flex items-center gap-1.5 text-xs text-red transition-colors hover:text-red disabled:cursor-not-allowed disabled:opacity-50"
                      title="Refresh your stats from X"
                    >
                      <RefreshCcw
                        className={`h-3.5 w-3.5 ${isRefreshingProfile ? "animate-spin" : ""}`}
                      />
                      <span>
                        {isRefreshingProfile ? "Refreshing…" : "Refresh profile"}
                      </span>
                    </button>
                  ) : null}
                </div>
                {/* Detail text */}
                <div className="text-sm text-primary-text">
                  {eligibilityReason && eligibilityReason.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1">
                      {eligibilityReason.map((reason, index) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  ) : (
                    "You are not eligible for rewards in this campaign."
                  )}
                </div>
              </div>
            </div>
          </BottomContentWrapper>
        );
      }

      // Priority 3: Fall back to client-side checks (only if backend doesn't provide info)
      // Calculate failing criteria count
      const totalCriteria = quest.criteria?.length || 0;
      let failingCount = 0;
      const failingReasons: string[] = [];

      if (user && quest.criteria && quest.criteria.length > 0) {
        for (const criterion of quest.criteria) {
          let isFailing = false;
          if (criterion.criteria === "min_followers") {
            if (
              criterion.count !== undefined &&
              (user.followers || 0) < criterion.count
            ) {
              isFailing = true;
              failingReasons.push(
                `Minimum ${criterion.count} followers required`,
              );
            }
          } else if (criterion.criteria === "min_smart_followers") {
            if (
              criterion.count !== undefined &&
              (user.smart_followers || 0) < criterion.count
            ) {
              isFailing = true;
              failingReasons.push(
                `Minimum ${criterion.count} smart followers required`,
              );
            }
          } else if (criterion.criteria === "is_verified_account") {
            if (!user.is_verified) {
              isFailing = true;
              failingReasons.push("Verified account required");
            }
          } else if (criterion.criteria === "is_smart_account") {
            if (!user.is_smart_account) {
              isFailing = true;
              failingReasons.push("Smart account required");
            }
          }
          if (isFailing) failingCount++;
        }
      }

      // Format the requirements text
      let requirementsText = "";
      if (failingReasons.length > 0) {
        // Format like "You need 200 smart followers and a verified account"
        const formattedReasons = failingReasons.map((reason) => {
          // Extract numbers and requirements
          if (reason.includes("smart followers")) {
            const match = reason.match(/(\d+)/);
            return match ? `${match[1]} smart followers` : "smart followers";
          } else if (reason.includes("followers")) {
            const match = reason.match(/(\d+)/);
            return match ? `${match[1]} followers` : "followers";
          } else if (reason.includes("Verified account")) {
            return "a verified account";
          } else if (reason.includes("Smart account")) {
            return "a smart account";
          }
          return reason.toLowerCase();
        });
        requirementsText = `You need ${formattedReasons.join(" and ")}`;
      } else {
        requirementsText = "You are not eligible for this campaign";
      }

      return (
        <BottomContentWrapper>
          <div className="flex items-start gap-3">
            {/* Red warning icon */}
            <AlertTriangle className="w-5 h-5 text-red flex-shrink-0 mt-0.5" />
            <div className="flex flex-col flex-1">
              {/* Main warning text */}
              <div className="text-base font-bold text-red mb-1">
                {totalCriteria > 0
                  ? `${failingCount}/${totalCriteria} eligibility criteria not fulfilled`
                  : "Not Eligible"}
              </div>
              {/* Detail text */}
              <div className="text-sm text-primary-text">
                {requirementsText}
              </div>
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 6: Add Wallet (if needed for non-raffle quests)
    if (!quest.is_raffle && !hasRequiredWallet) {
      return (
        <BottomContentWrapper>
          <div className="flex items-center justify-between">
            <LeftSideInfo />
            <Button

              onClick={() => {
                if (isMobile) {
                  router.push("/add-wallets");
                } else {
                  openWalletDialog();
                }
              }}
            >
              Add Wallet
            </Button>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 7: Claim in progress (for non-raffle quests when all tasks completed)
    if (
      !quest.is_raffle &&
      allTasksCompleted &&
      job &&
      (job.status === "pending" || job.status === "processing")
    ) {
      return (
        <BottomContentWrapper>
          <div className="flex items-center justify-between">
            <LeftSideInfo />
            <Button >Claim in progress</Button>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 8: Claim button (for non-raffle quests when all tasks completed)
    if (!quest.is_raffle && allTasksCompleted) {
      // Check if quest is eligible for claiming
      if (!isQuestEligibleForTasks(quest)) {
        return null; // Quest ended/full already handled above
      }

      // Check if user needs wallet for claiming
      if (!hasRequiredWallet) {
        return (
          <BottomContentWrapper>
            <div className="flex items-center justify-between">
              <LeftSideInfo />
              <Button onClick={() => router.push("/add-wallets")}>
                Add Wallet
              </Button>
            </div>
          </BottomContentWrapper>
        );
      }

      // Show Claim button
      const firstTaskId = quest.tasks?.[0]?.task_id;
      if (firstTaskId) {
        return (
          <BottomContentWrapper>
            <div className="flex items-center justify-between">
              <LeftSideInfo />
              <Button

                onClick={(e) => {
                  e.stopPropagation();
                  handleTaskVerification(firstTaskId);
                }}
              >
                Claim
              </Button>
            </div>
          </BottomContentWrapper>
        );
      }
    }

    // Priority 9: User needs wallet for raffle (when all tasks completed)
    if (quest.is_raffle && allTasksCompleted && !hasRequiredWallet) {
      return (
        <BottomContentWrapper>
          <div className="flex items-center justify-between">
            <LeftSideInfo />
            <Button onClick={() => router.push("/add-wallets")}>
              Add Wallet
            </Button>
          </div>
        </BottomContentWrapper>
      );
    }

    // Priority 10: Eligible for raffle draw
    if (quest.is_raffle && allTasksCompleted) {
      return (
        <BottomContentWrapper>
          <div className="flex items-center justify-between">
            <LeftSideInfo />
            <div className="flex flex-col items-end ml-4 font-bold">
              <div className="text-lg  text-red">
                You&apos;re eligible for raffle
              </div>
              <div className="text-sm text-secondary-text mt-1 flex items-center gap-1">
                Win upto ${rewardAmountUsd.toFixed(2)}
                <img src={"/usdc.svg"} alt="USDC" className="w-4 h-4" />
                USDC
              </div>
            </div>
          </div>
        </BottomContentWrapper>
      );
    }

    // No status to show
    return null;
  };

  return (
    <div className="space-y-8 pb-28 sm:pb-28">
      {/* Quest reward job status (if any recent verification triggered a payout job) */}
      {job && (
        <div
          className={`rounded-md border px-3 py-2 text-xs gap-2 ${rewardStatus.isCompleted
            ? "border-green bg-green-bg"
            : rewardStatus.isFailed && rewardStatus.isNonRetriable
              ? "border-yellow bg-yellow-bg"
              : rewardStatus.isFailed
                ? "border-red bg-red-bg"
                : "border-subtle-border bg-secondary-bg"
            }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex flex-col gap-1 flex-1">
              <div className="flex items-center gap-2">
                {rewardStatus.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin text-yellow" />
                )}
                {rewardStatus.isProcessing && (
                  <Loader2 className="h-4 w-4 animate-spin text-blue" />
                )}
                {rewardStatus.isCompleted && (
                  <CheckCircle2 className="h-4 w-4 text-green" />
                )}
                {rewardStatus.isFailed && !rewardStatus.isNonRetriable && (
                  <AlertCircle className="h-4 w-4 text-red" />
                )}
                {rewardStatus.isFailed && rewardStatus.isNonRetriable && (
                  <AlertCircle className="h-4 w-4 text-yellow" />
                )}
                <span className="font-medium text-light-primary">
                  Reward payout status
                </span>
              </div>
              <span
                className={`text-sm ${rewardStatus.isCompleted
                  ? "text-green"
                  : rewardStatus.isFailed && rewardStatus.isNonRetriable
                    ? "text-yellow"
                    : rewardStatus.isFailed
                      ? "text-red"
                      : "text-light-tertiary"
                  }`}
              >
                {rewardStatus.statusMessage}
              </span>

              {/* Show amount for completed rewards */}
              {rewardStatus.isCompleted &&
                rewardStatus.amount !== undefined && (
                  <span className="text-xs text-light-tertiary">
                    Amount: {rewardStatus.amount} tokens
                  </span>
                )}

              {/* Show retry info for failed jobs (only for retriable errors) */}
              {rewardStatus.isFailed &&
                !rewardStatus.isNonRetriable &&
                rewardStatus.retryCount !== undefined &&
                rewardStatus.maxRetries !== undefined && (
                  <span className="text-xs text-light-tertiary">
                    Attempts: {rewardStatus.retryCount} /{" "}
                    {rewardStatus.maxRetries}
                  </span>
                )}

              {/* Show error details for failed jobs (collapsible, only for retriable errors) */}
              {rewardStatus.isFailed &&
                !rewardStatus.isNonRetriable &&
                rewardStatus.error && (
                  <details className="mt-1">
                    <summary className="text-xs text-light-tertiary cursor-pointer hover:text-light-secondary">
                      Technical details
                    </summary>
                    <pre className="mt-1 text-xs whitespace-pre-wrap break-words text-red max-h-32 overflow-y-auto">
                      {rewardStatus.error}
                    </pre>
                  </details>
                )}

              {/* Special message for already rewarded */}
              {rewardStatus.isFailed && rewardStatus.isAlreadyRewarded && (
                <span className="text-xs text-yellow mt-1">
                  This wallet address is already rewarded for this campaign.
                  This wallet might be associated with another account as well.
                </span>
              )}

              {/* Special message for reward pool full */}
              {rewardStatus.isFailed && rewardStatus.isRewardPoolFull && (
                <span className="text-xs text-yellow mt-1">
                  All rewards for this campaign have been distributed. The
                  reward pool is now empty.
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 flex-shrink-0">
              {/* Transaction hash link */}
              {rewardStatus.txHash && (
                <Button

                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    const url = getTransactionUrl(
                      quest.chain || "",
                      rewardStatus.txHash || "",
                    );
                    window.open(url, "_blank");
                  }}
                >
                  View Tx
                  <ArrowUpRight className="ml-1 h-3 w-3" />
                </Button>
              )}

              {/* Retry button for failed, retriable errors */}
              {rewardStatus.isFailed &&
                !rewardStatus.isNonRetriable &&
                rewardStatus.canRetry && (
                  <Button

                    onClick={(e) => {
                      e.stopPropagation();
                      handleRetryVerification();
                    }}
                  >
                    <RotateCcw className="mr-1 h-3 w-3" />
                    Try again
                  </Button>
                )}

              {/* Share button for completed rewards */}
              {rewardStatus.isCompleted && (
                <Button

                  onClick={(e) => {
                    e.stopPropagation();
                    handleSharePayoutOnX();
                  }}
                >
                  Share on 𝕏
                  <ArrowUpRight className="ml-1 h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Eligibility Status Card - Show when user is not eligible (same format as reward payout status) */}
      {/* {!job && !hasRaffleWin && userProgress && !isEligible && eligibilityMessage && (
        <div className="rounded-md border border-yellow bg-yellow-bg px-3 py-2 text-xs gap-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex flex-col gap-1 flex-1">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-yellow" />
                <span className="font-medium text-light-primary">
                  Not Eligible for Rewards
                </span>
              </div>
              <span className="text-sm text-yellow">
                {eligibilityMessage}
              </span>
              Show additional context if tasks are completed
              {userProgress.all_tasks_completed && (
                <span className="text-xs text-yellow mt-1">
                  You've completed all tasks, but you're not eligible for rewards.
                </span>
              )}
            </div>
          </div>
        </div>
      )} */}

      {/* Raffle win status (show card when user has won a raffle, even without a job) */}
      {!job && hasRaffleWin && (
        <div className="flex flex-row sm:items-center justify-between rounded-md border border-neutral-border bg-secondary-bg px-3 py-2 text-xs gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-primary-text">
              Reward payout status
            </span>
            <span className="text-tertiary-text">
              Reward transfer completed.
            </span>
          </div>
          <div className="flex items-center justify-end gap-2">
            {raffleWinTxHash && (
              <Button

                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  const url = getTransactionUrl(
                    quest.chain || "",
                    raffleWinTxHash || "",
                  );
                  window.open(url, "_blank");
                }}
              >
                View Tx
                <ArrowUpRight className="ml-1 h-3 w-3" />
              </Button>
            )}
            <Button

              onClick={(e) => {
                e.stopPropagation();
                handleShareRaffleWinOnX();
              }}
            >
              Share on 𝕏
              <ArrowUpRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      {/* Campaign Status and CTAs Section - Desktop: Before Tasks */}
      {(() => {
        const bottomContent = getBottomContent();
        if (!bottomContent) {
          return null;
        }
        return (
          <div className="hidden md:block bg-secondary-bg">{bottomContent}</div>
        );
      })()}

      {/* Tasks Section */}
      <div className="space-y-4">
        {/* Task Header with Edit Button */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary-text" />
            <h2 className="text-xl font-semibold text-primary-text">
              Tasks to Complete ({quest.tasks?.length || 0})
            </h2>
          </div>
          {isQuestManager && (
            <div className="flex w-full sm:w-auto items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setParticipantPreviewOpen(true)}
              >
                <Eye className="w-4 h-4 mr-1.5" />
                <span>Preview as Participant</span>
              </Button>
              {/* Edit Tasks Button - Only visible to creator/admin and only if campaign hasn't started */}
              {!hasQuestStarted(quest.start_date) && (
                <Button
                  onClick={() => {
                    router.push(`/studio/campaigns/${questId}/tasks`);
                  }}
                  className="flex items-center gap-2"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit Tasks</span>
                </Button>
              )}
            </div>
          )}
        </div>
        {/* Tasks List */}
        <div className="space-y-0">
          {quest.tasks?.map((task, index) => {
            const responseTx = (lastVerificationResponse as any)?.user_tx_hash;

            // Get actual tokens earned from the first completed task
            const taskWithTokens = quest.tasks?.find(
              (t) => t.user_tokens_earned && t.user_tokens_earned > 0,
            );
            const responseTokens =
              (lastVerificationResponse as any)?.user_tokens_earned || 0;
            const questLevelTokens = (quest as any)?.user_tokens_earned || 0;
            const actualTokensEarned =
              responseTokens > 0
                ? responseTokens
                : questLevelTokens > 0
                  ? questLevelTokens
                  : taskWithTokens?.user_tokens_earned || 0;

            // Fallback to calculated amount if no actual tokens earned is available
            const perUserReward =
              actualTokensEarned > 0
                ? actualTokensEarned / 1e6 // Convert from wei to tokens
                : quest.total_users_to_reward && quest.total_users_to_reward > 0
                  ? quest.reward_pool / quest.total_users_to_reward
                  : 0;
            const taskDisabled = isTaskDisabled(task);
            return (
              <div
                key={task.task_id}
                className={`bg-secondary-bg border-neutral-border border-b p-4 `}
              >
                <div className="p-0 flex items-start gap-2">
                  {/* X Icon with alternating colors */}
                  <div
                    className={`${index % 2 === 0
                      ? "bg-red text-inverse-text"
                      : "bg-secondary-bg text-red border border-red"
                      }  p-1.5 rounded-lg`}
                  >
                    <XIcon width={12} height={12} />
                  </div>
                  <div className="flex-1">
                    {/* Task Row */}
                    <div
                      className={`${isMobile
                        ? "flex items-start justify-between"
                        : "flex items-start justify-between "
                        }`}
                    >
                      {/* Task Info Section */}
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className={`flex-1 text-sm ${taskDisabled
                            ? "text-disabled-text"
                            : "text-primary-text"
                            }`}
                        >
                          {/* Follow Task */}
                          {task.task_type === "follow" && (
                            <XFollowTask.Title
                              task={task}
                              render={({ handle }) => (
                                <ProfileHoverLink
                                  handle={task.task_follow_handle || ""}
                                  className={`${taskDisabled
                                    ? "text-disabled-text"
                                    : "text-primary-text hover:underline"
                                    }`}
                                >
                                  {handle}
                                </ProfileHoverLink>
                              )}
                            />
                          )}
                          {/* Tweet Task */}
                          {task.task_type === "tweet" && (
                            <div className="flex flex-col gap-1">
                              {(() => {
                                const plural =
                                  task.task_count && task.task_count > 1;
                                const countLabel = task.task_count
                                  ? `${task.task_count} tweet${plural ? "s" : ""
                                  }`
                                  : "a tweet";
                                if (task.task_tweet_hashtag) {
                                  return (
                                    <span>
                                      Write {countLabel} with #
                                      {task.task_tweet_hashtag.replace(
                                        /^#/,
                                        "",
                                      )}
                                      . Follow the guidelines below.
                                    </span>
                                  );
                                }
                                if (task.task_tweet_cashtag) {
                                  return (
                                    <span>
                                      Write {countLabel} with $
                                      {task.task_tweet_cashtag.replace(
                                        /^\$/,
                                        "",
                                      )}
                                      . Follow the guidelines below.
                                    </span>
                                  );
                                }
                                if (task.task_tweet_handle) {
                                  return (
                                    <span>
                                      Write {countLabel} mentioning{" "}
                                      <ProfileHoverLink
                                        handle={task.task_tweet_handle}
                                        className={`${taskDisabled
                                          ? "text-disabled-text"
                                          : "text-primary-text hover:underline"
                                          }`}
                                      >
                                        @{task.task_tweet_handle}
                                      </ProfileHoverLink>
                                      . Follow the guidelines below.
                                    </span>
                                  );
                                }
                                if (task.task_tweet_website) {
                                  return (
                                    <span>
                                      Write {countLabel} sharing the URL below.
                                      Follow the guidelines below.
                                    </span>
                                  );
                                }
                                return (
                                  <span>
                                    Write {countLabel}. Follow the guidelines
                                    below.
                                  </span>
                                );
                              })()}
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                {task.task_tweet_handle && (
                                  <ProfileHoverLink
                                    handle={task.task_tweet_handle}
                                    className={`px-2 py-0.5 rounded-full bg-tertiary-bg border border-neutral-border ${taskDisabled
                                      ? "text-disabled-text"
                                      : "text-primary-text hover:underline"
                                      }`}
                                  >
                                    @{task.task_tweet_handle}
                                  </ProfileHoverLink>
                                )}
                                {task.task_tweet_hashtag && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full bg-tertiary-bg border border-neutral-border ${taskDisabled
                                      ? "text-disabled-text"
                                      : "text-primary-text"
                                      }`}
                                  >
                                    #{task.task_tweet_hashtag.replace(/^#/, "")}
                                  </span>
                                )}
                                {task.task_tweet_cashtag && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full bg-surface-secondary-bg border border-neutral-border ${taskDisabled
                                      ? "text-disabled-text"
                                      : "text-primary-text"
                                      }`}
                                  >
                                    $
                                    {task.task_tweet_cashtag.replace(/^\$/, "")}
                                  </span>
                                )}
                                {task.task_tweet_website && (
                                  <a
                                    href={task.task_tweet_website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`px-2 py-0.5 rounded-full bg-tertiary-bg border border-neutral-border w-full sm:w-auto max-w-full overflow-hidden break-all ${taskDisabled
                                      ? "text-disabled-text pointer-events-none"
                                      : "text-primary-text hover:underline"
                                      }`}
                                  >
                                    <span className="break-all">
                                      {task.task_tweet_website}
                                    </span>
                                  </a>
                                )}
                                {task.task_count && task.task_count > 1 && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full bg-tertiary-bg border border-neutral-border ${taskDisabled
                                      ? "text-disabled-text"
                                      : "text-primary-text"
                                      }`}
                                  >
                                    {task.task_count} times
                                  </span>
                                )}
                                {task.task_image_required && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full bg-tertiary-bg border border-neutral-border ${taskDisabled
                                      ? "text-disabled-text"
                                      : "text-primary-text"
                                      }`}
                                  >
                                    with image
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                          {/* Retweet Task */}
                          {task.task_type === "retweet" &&
                            task.task_tweet_id && (
                              <span>
                                Retweet the{" "}
                                <TweetHoverLink
                                  url={`https://x.com/i/status/${task.task_tweet_id}`}
                                  className={`${taskDisabled
                                    ? "text-disabled-text"
                                    : "text-primary-text hover:underline"
                                    }`}
                                >
                                  Tweet
                                </TweetHoverLink>
                              </span>
                            )}
                          {/* Reply Task */}
                          {task.task_type === "reply" && task.task_tweet_id && (
                            <span>
                              Reply to the{" "}
                              <TweetHoverLink
                                url={`https://x.com/i/status/${task.task_tweet_id}`}
                                className={`${taskDisabled
                                  ? "text-disabled-text"
                                  : "text-primary-text hover:underline"
                                  }`}
                              >
                                Tweet
                              </TweetHoverLink>
                            </span>
                          )}
                          {/* Quote Tweet Task */}
                          {task.task_type === "quote_tweet" &&
                            task.task_tweet_id && (
                              <span>
                                Quote the{" "}
                                <TweetHoverLink
                                  url={`https://x.com/i/status/${task.task_tweet_id}`}
                                  className={`${taskDisabled
                                    ? "text-disabled-text"
                                    : "text-primary-text hover:underline"
                                    }`}
                                >
                                  Tweet
                                </TweetHoverLink>
                              </span>
                            )}
                          {/* Reply or Quote Task */}
                          {task.task_type === "reply_or_quote" &&
                            task.task_tweet_id && (
                              <span>
                                Reply to or quote the{" "}
                                <TweetHoverLink
                                  url={`https://x.com/i/status/${task.task_tweet_id}`}
                                  className={`${taskDisabled
                                    ? "text-disabled-text"
                                    : "text-primary-text hover:underline"
                                    }`}
                                >
                                  Tweet
                                </TweetHoverLink>
                              </span>
                            )}
                          {/* Join Telegram Group/Channel Task */}
                          {(task.task_type as any) === "join_telegram_group" &&
                            (task as any).task_join_tg_url && (
                              <span>
                                Join the Telegram{" "}
                                <a
                                  href={(task as any).task_join_tg_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`${taskDisabled
                                    ? "text-disabled-text pointer-events-none"
                                    : "text-primary-text hover:underline"
                                    }`}
                                  onClick={(e) => {
                                    if (taskDisabled) {
                                      e.preventDefault();
                                    }
                                  }}
                                >
                                  Group/Channel
                                </a>
                                {(task as any).task_join_tg && (
                                  <span className="text-tertiary-text text-xs ml-2">
                                    (ID: {(task as any).task_join_tg})
                                  </span>
                                )}
                              </span>
                            )}
                          {/* Custom Task */}
                          {(task.task_type as any) === "custom" && (
                            <div className="flex flex-col gap-1">
                              <span>Complete Questionnaire</span>
                            </div>
                          )}
                          {/* Fallback for unknown task types or missing data */}
                          {!task.task_type ||
                            (task.task_type !== "follow" &&
                              task.task_type !== "tweet" &&
                              task.task_type !== "retweet" &&
                              task.task_type !== "reply" &&
                              task.task_type !== "reply_or_quote" &&
                              task.task_type !== "quote_tweet" &&
                              (task.task_type as any) !== "custom" &&
                              task.task_type !== "join_telegram_group" && (
                                <span>
                                  {task.task_type
                                    ? `Complete ${task.task_type} task`
                                    : "Complete task"}
                                </span>
                              ))}
                        </div>
                      </div>

                      {/* Status and Action Section */}
                      <div
                        className={`flex flex-row  ${isMobile ? "items-center justify-end " : "items-end"
                          }`}
                      >
                        {/* Task Status - Only show task-specific statuses */}
                        {task.user_status === "completed" && (
                          <div
                            className={` text-green-text sm:border-green sm:border font-medium text-xs flex items-center ${isMobile
                              ? "w-full px-3 py-2 rounded-lg justify-center"
                              : "rounded-sm px-2 py-1 gap-2"
                              }`}
                          >
                            {/* Green square with white checkmark */}
                            <div className="w-4 h-4 bg-green-text rounded-sm flex items-center justify-center">
                              <svg
                                className="w-3 h-3 text-white"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </div>
                            {!isMobile && "Done"}
                          </div>
                        )}
                        {((optimisticUnderReview.has(task.task_id) &&
                          task.user_status !== "completed") ||
                          task.user_status === "under_review") && (
                            <div
                              className={`bg-transparent sm:bg-primary-bg text-yellow-text sm:border-yellow-text sm:border-2 font-medium text-xs flex items-center ${isMobile
                                ? "w-full px-2 py-1 rounded-lg justify-center"
                                : "rounded-sm px-2 py-1 gap-2"
                                }`}
                            >
                              {/* hourglass icon*/}
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 16 16"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M8 8L4.2 5.15C4.1379 5.10343 4.0875 5.04303 4.05279 4.97361C4.01807 4.90418 4 4.82762 4 4.75V2.5C4 2.36739 4.05268 2.24021 4.14645 2.14645C4.24021 2.05268 4.36739 2 4.5 2H11.5C11.6326 2 11.7598 2.05268 11.8536 2.14645C11.9473 2.24021 12 2.36739 12 2.5V4.7275C11.9998 4.80459 11.9817 4.88059 11.9472 4.94955C11.9127 5.0185 11.8628 5.07855 11.8013 5.125L8 8Z"
                                  stroke="#F1A720"
                                  stroke-width="1.5"
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                />
                                <path
                                  d="M8 8L4.2 10.85C4.1379 10.8966 4.0875 10.957 4.05279 11.0264C4.01807 11.0958 4 11.1724 4 11.25V13.5C4 13.6326 4.05268 13.7598 4.14645 13.8536C4.24021 13.9473 4.36739 14 4.5 14H11.5C11.6326 14 11.7598 13.9473 11.8536 13.8536C11.9473 13.7598 12 13.6326 12 13.5V11.2725C12 11.1952 11.982 11.119 11.9475 11.0498C11.913 10.9806 11.8629 10.9203 11.8013 10.8737L8 8Z"
                                  stroke="#F1A720"
                                  stroke-width="1.5"
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                />
                              </svg>

                              <>
                                {!isMobile && "Under Review "}
                                {timerCountdowns[task.task_id] > 0 &&
                                  `(${timerCountdowns[task.task_id]}s)`}
                              </>
                            </div>
                          )}


                        {/* Disabled Status Label */}
                        {taskDisabled &&
                          task.user_status !== "completed" &&
                          !optimisticUnderReview.has(task.task_id) &&
                          task.user_status !== "under_review" &&
                          task.user_status !== "rejected" &&
                          !(
                            (task.task_type as any) === "join_telegram_group" &&
                            !user?.tg_username
                          ) && (
                            <div
                              className={`bg-transparent  text-red  font-medium text-xs flex items-center gap-2 ${isMobile
                                ? "w-full px-3 py-2 rounded-lg justify-center"
                                : "rounded-sm px-2 py-1"
                                }`}
                            >
                              <AlertTriangle className="w-4 h-4 text-red" />
                              {getTaskDisabledReason(task) || "Not Available"}
                            </div>
                          )}

                        {/* Action and Verification Buttons */}
                        <div
                          className={`flex  items-center ${isMobile ? "justify-end " : "justify-end"
                            }`}
                        >
                          {/* Action Button - Only show start/retry buttons */}
                          {(() => {
                            const effectiveStatus = optimisticUnderReview.has(
                              task.task_id,
                            )
                              ? "under_review"
                              : task.user_status;

                            // Check backend eligibility - if backend says not eligible, don't show buttons
                            const backendIsEligible = userProgress?.is_eligible;
                            // Hide buttons only if backend explicitly says not eligible
                            // Don't hide if user is eligible (even if there's a message like "User is eligible")
                            const shouldHideForBackendEligibility =
                              backendIsEligible === false;

                            const canShowActions =
                              task.user_status !== "completed" &&
                              isUserEligible(quest) &&
                              !shouldHideForBackendEligibility &&
                              (quest.chain !== "solana" || hasAta !== false) &&
                              (effectiveStatus === "todo" ||
                                effectiveStatus === "rejected" ||
                                effectiveStatus === "pending" ||
                                !effectiveStatus);

                            return (
                              canShowActions && (
                                <div className="flex gap-1">
                                  {getTaskActionButton(task)}
                                </div>
                              )
                            );
                          })()}

                          {/* Verification Button - shown except when completed, has tx hash, or task is disabled */}
                          {(() => {
                            // Check backend eligibility - if backend says not eligible, don't show verify button
                            const backendIsEligible = userProgress?.is_eligible;
                            // Hide verify button only if backend explicitly says not eligible
                            // Don't hide if user is eligible (even if there's a message like "User is eligible")
                            const shouldHideForBackendEligibility =
                              backendIsEligible === false;

                            return (
                              !taskDisabled &&
                              !shouldHideForBackendEligibility &&
                              (quest.chain !== "solana" || hasAta !== false) &&
                              quest.status === "active" &&
                              task.user_status !== "completed" &&
                              !task.user_tx_hash
                            );
                          })() && (
                              <button
                                onClick={() =>
                                  handleTaskVerification(task.task_id)
                                }
                                disabled={verifyingTaskIds.has(task.task_id)}
                                className={`ml-0 sm:ml-2 inline-flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 ${verifyingTaskIds.has(task.task_id)
                                  ? " cursor-not-allowed"
                                  : " "
                                  }`}
                                title="Verify task completion"
                              >
                                {verifyingTaskIds.has(task.task_id) ? (
                                  <div className="w-4 h-4 border-2 border-yellow border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <RotateCcw className="w-4 h-4 text-yellow hover:text-yellow" />
                                )}
                              </button>
                            )}
                        </div>
                      </div>
                    </div>

                    {/* LLM Verification Message Section - shown when task fails verification */}
                    {(() => {
                      // Find the verification result for this task from lastVerificationResponse (from verification API)
                      const verificationResult =
                        lastVerificationResponse?.verification_results?.find(
                          (vr: any) => vr.task_id === task.task_id,
                        );

                      // Check multiple sources for LLM message, in priority order:
                      // 1. Direct on task (from quest details API)
                      // 2. In verification_data (from quest details API)
                      // 3. From verification API response
                      // 4. From old verification_result format
                      const llmMessage =
                        (task as any).llm_verification_message ||
                        (task as any).verification_data
                          ?.llm_verification_message ||
                        (task as any).verification_data?.verification_details
                          ?.llm_verification_message ||
                        verificationResult?.llm_verification_message ||
                        task.verification_result?.llm_verification_message;

                      // Show LLM message when:
                      // 1. Task status is "todo" or "rejected" (not verified)
                      // 2. LLM verification message exists
                      // 3. Task is not under review
                      const shouldShowLLMMessage =
                        (task.user_status === "todo" ||
                          task.user_status === "rejected") &&
                        !optimisticUnderReview.has(task.task_id) &&
                        llmMessage;

                      if (!shouldShowLLMMessage) return null;

                      return (
                        <div className="mt-3 pt-3 border-t border-red">
                          <div className="text-sm">
                            <div className="flex items-center gap-2 mb-2">
                              <AlertTriangle className="w-4 h-4 text-red flex-shrink-0" />
                              <div className="text-xs font-medium text-red">
                                Verification Issue
                              </div>
                            </div>
                            <div className="text-xs text-red leading-relaxed pl-6">
                              {llmMessage}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Guidelines Section */}
                    {(() => {
                      const isCustomTask = (task.task_type as any) === "custom";
                      const customDescription =
                        isCustomTask &&
                          typeof (task as any)?.task_custom_config?.description ===
                          "string"
                          ? (task as any).task_custom_config.description
                          : "";
                      const taskGuidanceText = isCustomTask
                        ? customDescription || (task as any).task_subtitle || ""
                        : task.task_description || "";

                      if (!taskGuidanceText) return null;

                      return (
                        <div className="mt-0">
                          <div className="text-xs">
                            <TruncatedDescription
                              text={taskGuidanceText}
                              disabled={taskDisabled}
                            />
                          </div>
                        </div>
                      );
                    })()}

                    {/* Verification Details Section */}
                    {task.user_status === "completed" &&
                      task.verification_result && (
                        <div className="mt-3 pt-3 border-t border-neutral-border">
                          <div className="text-sm">
                            <div className="text-primary-text mb-2 font-medium">
                              Verification Details
                            </div>
                            {task.verification_result?.message && (
                              <div className="text-secondary-text mb-2">
                                {task.verification_result.message}
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-primary-text">
                              {task.verification_result?.details?.cashtag && (
                                <div>
                                  <span className="text-secondary-text">
                                    Cashtag:{" "}
                                  </span>
                                  <span className="text-primary-text">
                                    {task.verification_result.details.cashtag}
                                  </span>
                                </div>
                              )}
                              {task.verification_result?.details?.hashtag && (
                                <div>
                                  <span className="text-secondary-text">
                                    Hashtag:{" "}
                                  </span>
                                  <span className="text-primary-text">
                                    {task.verification_result.details.hashtag}
                                  </span>
                                </div>
                              )}
                              {task.verification_result?.details
                                ?.handle_mention && (
                                  <div>
                                    <span className="text-secondary-text">
                                      Handle:{" "}
                                    </span>
                                    <span className="text-primary-text">
                                      @
                                      {
                                        task.verification_result.details
                                          .handle_mention
                                      }
                                    </span>
                                  </div>
                                )}
                              {typeof task.verification_result?.details
                                ?.required_count === "number" && (
                                  <div>
                                    <span className="text-secondary-text">
                                      Tweets Found:{" "}
                                    </span>
                                    <span className="text-primary-text">
                                      {task.verification_result.details
                                        .found_tweet_ids?.length || 0}{" "}
                                      of{" "}
                                      {
                                        task.verification_result.details
                                          .required_count
                                      }
                                    </span>
                                  </div>
                                )}
                              {task.verification_result?.details
                                ?.verification_source && (
                                  <div>
                                    <span className="text-secondary-text">
                                      Source:{" "}
                                    </span>
                                    <span className="text-primary-text capitalize">
                                      {
                                        task.verification_result.details
                                          .verification_source
                                      }
                                    </span>
                                  </div>
                                )}
                            </div>
                            {task.verification_result?.details?.found_tweet_ids
                              ?.length > 0 && (
                                <div className="mt-2">
                                  <div className="text-xs text-secondary-text mb-1">
                                    Found Tweets:
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {task.verification_result.details.found_tweet_ids.map(
                                      (tid: string, idx: number) => (
                                        <a
                                          key={idx}
                                          href={`https://x.com/i/status/${tid}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-xs text-primary-text underline hover:text-secondary-text"
                                        >
                                          {tid}
                                        </a>
                                      ),
                                    )}
                                  </div>
                                </div>
                              )}
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Campaign Status and CTAs Section - Mobile: Bottom of Page */}
      {(() => {
        const bottomContent = getBottomContent();
        if (!bottomContent) {
          return null;
        }
        return (
          <div className="fixed bottom-0 left-0 right-0 md:hidden z-50 bg-secondary-bg border-t border-subtle-border border-dashed p-4">
            {bottomContent}
          </div>
        );
      })()}

      {/* Content Lab Dialog */}
      <CampaignUserPreviewModal
        open={participantPreviewOpen}
        onOpenChange={setParticipantPreviewOpen}
        campaignTitle={quest.title || "Untitled Campaign"}
        tasks={quest.tasks || []}
        title="Preview as Participant"
      />

      <Dialog open={contentLabOpen} onOpenChange={setContentLabOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-primary-bg border-neutral-border p-0">
          <DialogTitle className="sr-only">Content Lab</DialogTitle>
          {selectedTaskForContentLab && (
            <QuestContentLab
              task={selectedTaskForContentLab}
              questCreatorHandle={quest.creator_x_handle}
              onPost={async (
                content: string,
                actionType?: "reply" | "quote",
              ) => {
                // Close the dialog first
                setContentLabOpen(false);

                try {
                  // Create the task without opening a URL (Content Lab handles the URL)
                  if (createTaskOnly) {
                    await createTaskOnly(selectedTaskForContentLab.task_id);
                  } else {
                    // Fallback if createTaskOnly not provided
                    throw new Error("createTaskOnly function not available");
                  }

                  // Optimistically mark under_review
                  setOptimisticUnderReview((prev) => {
                    const next = new Set(prev);
                    next.add(selectedTaskForContentLab.task_id);
                    return next;
                  });

                  // Set up timer for automatic verification (30 seconds for tweet-ish tasks)
                  const verificationDelay = 30000;
                  const timer = setTimeout(() => {
                    handleTaskVerification(selectedTaskForContentLab.task_id);
                  }, verificationDelay);

                  // Store the timer reference
                  setUnderReviewTimers((prev) => ({
                    ...prev,
                    [selectedTaskForContentLab.task_id]: timer,
                  }));

                  // Build Twitter intent URL with the generated content
                  const task = selectedTaskForContentLab;
                  let twitterUrl = "";

                  if (task.task_type === "tweet") {
                    // Build tweet URL with the user's content
                    twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                      content,
                    )}`;
                  } else if (task.task_type === "reply") {
                    // Build reply URL
                    if (task.task_tweet_id) {
                      twitterUrl = `https://x.com/intent/tweet?in_reply_to=${task.task_tweet_id
                        }&text=${encodeURIComponent(content)}`;
                    } else {
                      // Fallback if no tweet_id
                      twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                        content,
                      )}`;
                    }
                  } else if (task.task_type === "quote_tweet") {
                    // Build quote tweet URL
                    if (task.task_tweet_id) {
                      twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                        content,
                      )}&url=https://x.com/i/status/${task.task_tweet_id}`;
                    } else {
                      // Fallback if no tweet_id
                      twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                        content,
                      )}`;
                    }
                  } else if (task.task_type === "reply_or_quote") {
                    // Build reply or quote URL based on actionType
                    if (task.task_tweet_id) {
                      if (actionType === "quote") {
                        // Build quote tweet URL
                        twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                          content,
                        )}&url=https://x.com/i/status/${task.task_tweet_id}`;
                      } else {
                        // Default to reply URL (or if actionType is "reply")
                        twitterUrl = `https://x.com/intent/tweet?in_reply_to=${task.task_tweet_id
                          }&text=${encodeURIComponent(content)}`;
                      }
                    } else {
                      // Fallback if no tweet_id
                      twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                        content,
                      )}`;
                    }
                  }

                  // Open Twitter with the generated content (only one popup now)
                  if (twitterUrl) {
                    // Small delay to ensure dialog closes smoothly before opening new window
                    setTimeout(() => {
                      window.open(twitterUrl, "_blank");
                    }, 100);
                  }
                } catch (error) {
                  console.error("Error posting content:", error);
                  toast({
                    title: "Error",
                    description: "Failed to start task. Please try again.",
                    variant: "destructive",
                  });
                }

                // Clear selected task
                setSelectedTaskForContentLab(null);
              }}
              onClose={() => {
                setContentLabOpen(false);
                setSelectedTaskForContentLab(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <CustomTaskSubmissionModal
        open={customTaskModalOpen}
        task={selectedCustomTask}
        isSubmitting={isSubmittingCustomTask}
        onOpenChange={(open) => {
          setCustomTaskModalOpen(open);
          if (!open && !isSubmittingCustomTask) {
            setSelectedCustomTask(null);
          }
        }}
        onCancel={() => {
          if (isSubmittingCustomTask) return;
          setCustomTaskModalOpen(false);
          setSelectedCustomTask(null);
        }}
        onSubmit={handleCustomTaskSubmit}
      />
      {/* Celebration Modal (same as campaigns grid) */}
      {showCelebrationModal && (
        <CelebrationModal
          open={showCelebrationModal}
          onOpenChange={setShowCelebrationModal}
          quest={quest as any}
        />
      )}
    </div>
  );
}
