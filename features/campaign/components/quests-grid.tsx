"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wallet, Warning } from "@phosphor-icons/react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { Quest, QuestTask } from "@/lib/types";
import { useWalletDialog } from "@/contexts/WalletDialogContext";
import { getTransactionUrl } from "@/lib/utils";
import {
  ArrowUpRight,
  Clock,
  Frown,
  Loader2,
  RadioTower,
  AlertTriangle,
  Hourglass,
  Users,
} from "@/components/icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  truncateText,
  getRequiredWalletForChain,
  usdChainIcon,
} from "@/lib/helper";
import { getEndsInCountdown } from "@/features/campaign/countdown";
import * as XFollowTask from "@/features/task/domain/follow-task";
import { renderDesc } from "@/features/task/domain/engagement-task";
import { EngagementTask, TweetTask } from "@/features/task/domain/index";
import { TTweetTask } from "@/features/task/domain";

interface QuestsGridProps {
  quests: Quest[];
  loading: boolean;
  user: any;
  isUserEligible: (quest: Quest) => boolean;
  getEligibilityReason: (quest: Quest) => string[] | null;
  openTaskModal: (quest: Quest) => void;
  hasUnderReviewTask: (quest: Quest) => boolean;
  verifyingQuestId: string | null;
  login: () => void;
  isProcessing: boolean;
  // New loading states for different actions
  openingTaskModalQuestId: string | null;
  hasMore: boolean;
  onLoadMore: () => void;
  handleSort: (
    key: "reward_amount" | "claimed_by" | "time_left" | null,
  ) => void;
  getSortIcon: (
    key: "reward_amount" | "claimed_by" | "time_left" | null,
  ) => React.ReactNode;
}

// Task type configuration for icons and colors
const taskTypeConfig: Record<
  QuestTask["task_type"],
  {
    icon: any;
    label: string;
    color: string;
    bgColor: string;
    borderColor: string;
  }
> = {
  follow: {
    icon: null,
    label: "Follow",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-primary-border",
  },
  tweet: {
    icon: null,
    label: "Tweet",
    color: "text-yellow",
    bgColor: "bg-primary-bg",
    borderColor: "border-primary-border",
  },
  retweet: {
    icon: null,
    label: "Retweet",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-primary-border",
  },
  reply: {
    icon: null,
    label: "Reply",
    color: "text-tertiary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-primary-border",
  },
  quote_tweet: {
    icon: null,
    label: "Quote",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-primary-border",
  },
  reply_or_quote: {
    icon: null,
    label: "Reply or Quote",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-primary-border",
  },
  join_telegram_group: {
    icon: null,
    label: "Join Telegram",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
  },
  x_dm: {
    icon: null,
    label: "𝕏 DM",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
  },
} as any;

// Get time remaining helper
const getTimeRemaining = (endDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date();
  const end = new Date(endDate);

  // Ensure both dates are treated as UTC for accurate comparison
  const nowUTC = now.getTime() + offset * 60 * 1000;
  const endUTC = end.getTime(); // endDate is already UTC

  const diff = endUTC - nowUTC;

  if (diff <= 0) return "Ended";

  const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor(
    (diff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24),
  );
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (months > 0) return `${months}m ${days}d`;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

// Get time until start helper
const getTimeUntilStart = (startDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date();
  const start = new Date(startDate);
  const diff = start.getTime() - (now.getTime() + offset * 60 * 1000);

  if (diff <= 0) return null; // Already started

  const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor(
    (diff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24),
  );
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (months > 0) return `${months}m ${days}d`;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

// Check if quest has started
const hasQuestStarted = (startDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date().getTime() + offset * 60 * 1000;
  const start = new Date(startDate).getTime();
  return now >= start;
};

const hasDmActionEnabled = (quest: Quest) => {
  if (quest.has_dm_service_addon === true) return true;

  const addons = quest.addons;
  if (Array.isArray(addons)) {
    return addons.some(
      (addon) => addon.trim().toLowerCase().replace(/-/g, "_") === "dm_service",
    );
  }

  return Boolean(addons?.dm_service);
};

/** e.g. "3 March – 8 March" for cross‑month ranges; falls back to end date only. */
function formatQuestCalendarRangeCompact(quest: Quest): string {
  const end = new Date(quest.end_date);
  if (Number.isNaN(end.getTime())) return "";

  const endPart = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
  }).format(end);

  if (!quest.start_date) {
    return endPart;
  }
  const start = new Date(quest.start_date);
  if (Number.isNaN(start.getTime())) {
    return endPart;
  }

  const startPart = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
  }).format(start);

  if (
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate()
  ) {
    return startPart;
  }

  return `${startPart} – ${endPart}`;
}

// Helper function to generate task description
const generateTaskDescription = (
  tasks: QuestTask[] | undefined,
  creatorHandle: string,
) => {
  if (!tasks || tasks.length === 0) return "No tasks";

  const primaryTask = tasks[0];

  let description = "";

  switch (primaryTask.task_type) {
    case "follow":
      description = XFollowTask.renderDesc({
        task: primaryTask,
        variant: "short",
      });
      break;
    case "tweet":
      // Check if this is an image-required tweet first
      description = TweetTask.renderDesc({
        task: primaryTask as TTweetTask,
        variant: "short"
      })
      if (!description) {
        description = "Create a Tweet";
      }
      break;

    case "retweet":
    case "reply":
    case "quote_tweet":
    case "reply_or_quote":
      description = EngagementTask.renderDesc({
        task: { task_type: primaryTask.task_type },
        variant: "short",
      });
      break;

    default:
      description = "Complete task";
  }

  // Add +1, +2 indicators if there are multiple tasks
  if (tasks.length > 1) {
    description += ` +${tasks.length - 1}`;
  }

  return description;
};

const hashToIndex = (seed: string, max: number) => {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash) % max;
};

const seededNumber = (seed: string, key: string, min: number, max: number) => {
  return min + hashToIndex(`${seed}:${key}`, max - min + 1);
};

const toDataUri = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const RANDOM_AVATAR_IDS = [
  7, 12, 18, 24, 31, 36, 44, 49, 52, 58, 63, 71, 78,
];

const getRandomAvatarSrc = (seed: string) =>
  `https://i.pravatar.cc/160?img=${RANDOM_AVATAR_IDS[hashToIndex(seed, RANDOM_AVATAR_IDS.length)]}`;

const FALLBACK_PALETTES = [
  {
    bgStart: "#47B8E0",
    bgEnd: "#8FE8FF",
    stripe: "#A4F4FF",
    dot: "#FFFFFF",
    accent: "#DB4446",
    accentSoft: "#FB7185",
    wave: "#0B5E8B",
    wave2: "#1685B8",
  },
  {
    bgStart: "#68C96B",
    bgEnd: "#B9F08F",
    stripe: "#D7FFAC",
    dot: "#F7FEE7",
    accent: "#DB4446",
    accentSoft: "#FECACA",
    wave: "#3D7D22",
    wave2: "#5FA52F",
  },
  {
    bgStart: "#5AA6FF",
    bgEnd: "#B8D8FF",
    stripe: "#D9EAFF",
    dot: "#EEF6FF",
    accent: "#DB4446",
    accentSoft: "#FDA4AF",
    wave: "#1E56B5",
    wave2: "#3372D9",
  },
  {
    bgStart: "#8C7BFF",
    bgEnd: "#C7BCFF",
    stripe: "#DFD8FF",
    dot: "#F3EEFF",
    accent: "#DB4446",
    accentSoft: "#FCA5A5",
    wave: "#5443BF",
    wave2: "#6E58DA",
  },
  {
    bgStart: "#2AC3BA",
    bgEnd: "#9AE7E1",
    stripe: "#C8F7F3",
    dot: "#ECFEFF",
    accent: "#DB4446",
    accentSoft: "#F87171",
    wave: "#177E79",
    wave2: "#229E96",
  },
  {
    bgStart: "#F6B143",
    bgEnd: "#FFE08F",
    stripe: "#FFEAB5",
    dot: "#FFF8E3",
    accent: "#DB4446",
    accentSoft: "#FCA5A5",
    wave: "#CF7A10",
    wave2: "#E7921F",
  },
];

const buildCampaignFallbackSvg = (seed: string) => {
  const variant = hashToIndex(seed, FALLBACK_PALETTES.length);
  const palette = FALLBACK_PALETTES[variant];

  const dotGap = seededNumber(seed, "dot-gap", 14, 22);
  const dotSize = seededNumber(seed, "dot-size", 2, 4);
  const stripeAngle = seededNumber(seed, "stripe-angle", 16, 44);
  const blobX1 = seededNumber(seed, "blob-x1", 20, 54);
  const blobY1 = seededNumber(seed, "blob-y1", 18, 54);
  const blobX2 = seededNumber(seed, "blob-x2", 92, 138);
  const blobY2 = seededNumber(seed, "blob-y2", 84, 132);
  const blobR1 = seededNumber(seed, "blob-r1", 24, 40);
  const blobR2 = seededNumber(seed, "blob-r2", 18, 32);
  const waveLift = seededNumber(seed, "wave", 12, 26);

  return toDataUri(
    `<svg width="160" height="160" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bg" x1="0" y1="0" x2="160" y2="160" gradientUnits="userSpaceOnUse"><stop stop-color="${palette.bgStart}"/><stop offset="1" stop-color="${palette.bgEnd}"/></linearGradient><pattern id="dots" width="${dotGap}" height="${dotGap}" patternUnits="userSpaceOnUse"><circle cx="${Math.floor(dotGap / 2)}" cy="${Math.floor(dotGap / 2)}" r="${dotSize}" fill="${palette.dot}" opacity="0.48"/></pattern><pattern id="stripes" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(${stripeAngle})"><rect x="0" y="0" width="7" height="20" fill="${palette.stripe}" opacity="0.28"/></pattern></defs><rect width="160" height="160" rx="16" fill="url(#bg)"/><rect width="160" height="160" rx="16" fill="url(#stripes)"/><rect width="160" height="160" rx="16" fill="url(#dots)"/><circle cx="${blobX1}" cy="${blobY1}" r="${blobR1}" fill="${palette.accent}" opacity="0.44"/><circle cx="${blobX2}" cy="${blobY2}" r="${blobR2}" fill="${palette.accentSoft}" opacity="0.44"/><path d="M0 ${110 - waveLift}C26 ${92 - waveLift} 44 ${90 - waveLift} 72 ${102 - waveLift}C96 ${112 - waveLift} 118 ${114 - waveLift} 160 ${95 - waveLift}V160H0V${110 - waveLift}Z" fill="${palette.wave}" opacity="0.56"/><path d="M0 ${126 - waveLift}C30 ${114 - waveLift} 52 ${116 - waveLift} 82 ${128 - waveLift}C106 ${138 - waveLift} 126 ${138 - waveLift} 160 ${126 - waveLift}V160H0V${126 - waveLift}Z" fill="${palette.wave2}" opacity="0.72"/><rect x="18" y="18" width="124" height="72" rx="14" fill="#FFFFFF" opacity="0.16"/></svg>`,
  );
};

const getQuestStatusBadge = (
  quest: Quest,
  user: any,
  isUserEligible: (quest: Quest) => boolean,
  getEligibilityReason: (quest: Quest) => string[] | null,
  hasUnderReviewTask: (quest: Quest) => boolean,
  openTaskModal: (quest: Quest) => void,
  verifyingQuestId: string | null,
  openingTaskModalQuestId: string | null,
  isMobile: boolean = false,
) => {
  // Check if quest has started first
  if (quest.start_date && !hasQuestStarted(quest.start_date)) {
    const timeUntilStart = getTimeUntilStart(quest.start_date);
    return (
      <Badge
        variant="green"
        className="font-medium text-[13px] flex items-center justify-between rounded-full w-auto px-1.5 py-0.5"
      >
        <Clock className="w-4 h-4 mr-1" />
        {isMobile ? `Starts ${timeUntilStart}` : `Starts in ${timeUntilStart}`}
      </Badge>
    );
  }

  // Condition 1: User is not eligible
  if (!isUserEligible(quest)) {
    const eligibilityReason = getEligibilityReason(quest);
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              className="font-medium text-[13px] flex items-center justify-between rounded-full w-auto px-1.5 py-0.5 bg-muted text-red border-transparent"
            >
              <AlertTriangle className="w-4 h-4 mr-1" />
              {isMobile ? "Not eligible" : "Not eligible"}
            </Badge>
          </TooltipTrigger>
          {eligibilityReason && eligibilityReason.length > 0 && (
            <TooltipContent>
              <ul className="list-disc list-inside space-y-1">
                {eligibilityReason.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            </TooltipContent>
          )}
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Check user's task completion status first (normalize missing status to "todo" like list API)
  const tasks = quest.tasks || [];
  const normalizedTasks = tasks.map((t) => ({
    ...t,
    user_status: t.user_status || "todo",
  }));
  const userTasks = normalizedTasks; // all tasks now have a status
  const completedTasks = userTasks.filter(
    (task) => task.user_status === "completed",
  );
  const underReviewTasks = userTasks.filter(
    (task) => task.user_status === "under_review",
  );
  const totalTasks = normalizedTasks.length;

  // Condition 2: User has completed all tasks and earned (highest priority)
  if (completedTasks.length === totalTasks && completedTasks.length > 0) {
    // Get actual tokens earned from the first completed task
    const taskWithTokens = completedTasks.find(
      (task) => task.user_tokens_earned && task.user_tokens_earned > 0,
    );
    const actualTokensEarned = taskWithTokens?.user_tokens_earned || 0;

    // Priority: user_reward from API > actualTokensEarned > calculated amount
    const rewardAmount =
      quest.user_reward !== undefined && quest.user_reward !== null
        ? quest.user_reward.toFixed(2)
        : actualTokensEarned > 0
          ? (actualTokensEarned / 1e6).toFixed(2) // Convert from wei to tokens
          : (quest.reward_pool / quest.total_users_to_reward).toFixed(2);

    // Find a completed task with transaction hash for Basescan redirect
    const taskWithTxHash = completedTasks.find((task) => task.user_tx_hash);

    if (taskWithTxHash?.user_tx_hash) {
      return (
        <Badge
          className={`text-primary-text font-medium text-[13px] flex items-center justify-between rounded-full w-auto px-1.5 py-0.5 animate-shining border border-neutral-border cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            const transactionUrl = getTransactionUrl(
              quest.chain || "",
              taskWithTxHash?.user_tx_hash || "",
            );
            window.open(transactionUrl, "_blank");
          }}
        >
          <Trophy className="w-3 h-3 mr-1 text-green" />+
          {Number(rewardAmount).toFixed(2)} USDC
          <ArrowUpRight className="w-4 h-4 ml-1" />
        </Badge>
      );
    } else {
      // For raffle quests, show "You are eligible for Raffle" when all tasks completed but no tx hash
      if (quest.is_raffle) {
        return (
          <Badge
            variant="yellow"
            className="font-medium text-[13px] flex items-center justify-between rounded-full w-auto px-1.5 py-0.5"
          >
            <Hourglass className="w-3 h-3 mr-1" />
            {isMobile ? "Waiting for draw" : "Waiting for draw"}
          </Badge>
        );
      }

      // For non-raffle quests, IF pool is exhausted or campaign ended → show Missed; ELSE show Claim
      if (!quest.is_raffle) {
        const isQuestFull =
          (quest.total_claimed || 0) >= (quest.total_users_to_reward || 0);
        const isQuestEnded = (() => {
          const now = new Date();
          const nowISO = now.toISOString().slice(0, 19);
          return quest.end_date < nowISO || quest.status !== "active";
        })();

        if (isQuestFull || isQuestEnded) {
          return (
            <Badge
              className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-between w-auto px-1.5 py-0.5 rounded-full`}
            >
              <Clock className="w-4 h-4 mr-1" />
              {isMobile ? "Missed" : "Missed"}
            </Badge>
          );
        }

        return (
          <Badge
            className={`bg-red text-inverse-text font-medium text-[13px] flex items-center justify-between w-auto px-1.5 py-0.5 rounded-full`}
          >
            <Trophy className="w-3 h-3 mr-1 text-white" />
            Claim
            <ArrowUpRight className="w-4 h-4 ml-1" />
          </Badge>
        );
      }

      // Check if there are still rewards left in the pool
      const usersWithRewards = quest.total_claimed || 0;
      const totalRewardsAvailable = quest.total_users_to_reward || 0;

      if (totalRewardsAvailable < usersWithRewards) {
        // No rewards left - user completed all tasks but too late
        return (
          <Badge
            className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-between w-auto px-1.5 py-0.5 rounded-full`}
          >
            No Rewards Left
            <Frown className="w-3 h-3 mr-1 text-white" />
          </Badge>
        );
      }
    }
  }

  // Condition 3: Only show when ALL tasks are under review
  if (underReviewTasks.length === totalTasks && totalTasks > 0) {
    const isVerifying = verifyingQuestId === quest.id;
    return (
      <Button
        // onClick={(e) => {
        //   e.stopPropagation();
        //   handleVerifyQuest(quest);
        // }}
        size={"xs"}
        disabled={isVerifying}
        className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-between w-auto px-1.5 py-0.5 rounded-full cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isVerifying ? (
          <>
            <Loader2 className="w-4 h-4 ml-1 animate-spin" />
            {isMobile ? "Checking..." : "Checking..."}
          </>
        ) : (
          <>
            {isMobile ? "Check" : "Check Progress"}
            <ArrowUpRight className="w-4 h-4 ml-1" />
          </>
        )}
      </Button>
    );
  }

  // Condition 4: User has completed some tasks but not all - show time left instead of continue button
  if (completedTasks.length > 0 && completedTasks.length < totalTasks) {
    const timeInfo =
      quest.start_date && !hasQuestStarted(quest.start_date)
        ? `Starts in ${getTimeUntilStart(quest.start_date)}`
        : quest.status === "active" || quest.status === "draft"
          ? ` ${getTimeRemaining(quest.end_date)} left`
          : "Ended";

    return (
      <div
        className={` ${timeInfo == "Ended"
          ? "bg-disabled-bg text-secondary-text "
          : "bg-green-bg text-green"
          } font-medium text-[13px] flex items-center justify-center w-auto px-1.5 py-0.5 rounded-full `}
      >
        <Clock className="w-4 h-4 mr-1" />
        <span>{timeInfo}</span>
        {timeInfo !== "Ended" && <ArrowUpRight className="w-4 h-4 ml-1" />}
      </div>
    );
  }

  // Check if quest is full or ended (only if user hasn't participated)
  const isQuestFull = (quest.total_claimed || 0) >= quest.total_users_to_reward;
  // const isQuestEnded =
  //   quest.status !== "active" || new Date(quest.end_date) < new Date();
  const isQuestEnded = (() => {
    const now = new Date();
    // Format current time in same ISO format as quest dates (UTC)
    const nowISO = now.toISOString().slice(0, 19); // "2025-09-23T06:05:56"

    return quest.end_date < nowISO;
  })();
  // Condition 5: Quest is full or ended (only for users who haven't participated)
  if (isQuestFull || isQuestEnded || quest?.status === "completed") {
    return (
      <Badge
        className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-between w-auto px-1.5 py-0.5 rounded-full`}
      >
        <Clock className="w-4 h-4 mr-1" />
        {isMobile ? "Missed" : "Missed"}
      </Badge>
    );
  }

  // Condition 6: User is eligible and has not participated (clean slate) - show time left instead of start button
  const timeInfo =
    quest.start_date && !hasQuestStarted(quest.start_date)
      ? `Starts in ${getTimeUntilStart(quest.start_date)}`
      : quest.status === "active" || quest.status === "draft"
        ? ` ${getTimeRemaining(quest.end_date)} left`
        : "Ended";

  return (
    <div
      className={` ${timeInfo == "Ended"
        ? "bg-disabled-bg text-secondary-text"
        : "bg-green-bg text-green"
        } font-medium text-[13px] flex items-center justify-center w-auto px-1.5 py-0.5 rounded-full`}
    >
      <Clock className="w-4 h-4 mr-1" />
      <span>{timeInfo}</span>
      {timeInfo !== "Ended" && <ArrowUpRight className="w-4 h-4 ml-1" />}
    </div>
  );
};

export function QuestsGrid({
  quests,
  loading,
  user,
  isUserEligible,
  getEligibilityReason,
  openTaskModal,
  hasUnderReviewTask,
  verifyingQuestId,
  login,
  isProcessing,
  openingTaskModalQuestId,
  hasMore,
  onLoadMore,
  handleSort,
  getSortIcon,
}: QuestsGridProps) {
  const observerTarget = useRef<HTMLDivElement>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && !loading && hasMore) {
        onLoadMore();
      }
    },
    [loading, hasMore, onLoadMore],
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

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const isMobile = useIsMobile();
  const router = useRouter();
  const { openWalletDialog } = useWalletDialog();

  // Function to handle quest card click for navigation
  const handleQuestCardClick = (quest: Quest) => {
    if (!user) {
      login();
      return;
    }

    // For non-raffle quests, require specific wallet based on chain
    if (!quest.is_raffle) {
      const requiredWallet = getRequiredWalletForChain(quest.chain || "");
      if (requiredWallet && !user[requiredWallet]) {
        if (isMobile) {
          router.push("/add-wallets");
        } else {
          openWalletDialog();
        }
        return;
      }
    }

    router.push(`/studio/campaigns/${quest.sharable_id}`);
  };

  if (loading && quests.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3 text-primary-text">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span className="text-lg font-medium">Loading quests...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Grid Layout */}
      <div className="mb-8 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
        {quests.map((quest) => {
          const endsInCountdown = getEndsInCountdown(quest.end_date, nowMs);
          const isQuestEnded =
            endsInCountdown === "Ended" || quest.status === "completed";
          const tasks = quest.tasks || [];
          const normalizedTasks = tasks.map((t) => ({
            ...t,
            user_status: t.user_status || "todo",
          }));

          const badgeSurface =
            "color-mix(in srgb, var(--primary-card) 88%, var(--tertiary-bg) 12%)";
          const badgeBorder = "var(--neutral-border)";
          const questCount = normalizedTasks.length;
          const cardStatus = quest.start_date && !hasQuestStarted(quest.start_date)
            ? "UPCOMING"
            : isQuestEnded
              ? "ENDED"
              : "LIVE";
          const statusMeta =
            cardStatus === "LIVE"
              ? {
                  color: "var(--red)",
                  Icon: RadioTower,
                }
              : cardStatus === "ENDED"
                ? {
                    color: "var(--secondary-text)",
                    Icon: Clock,
                  }
                : {
                    color: "var(--primary-text)",
                  Icon: Hourglass,
                };
          const statusLabel =
            cardStatus === "LIVE"
              ? `Ends in ${endsInCountdown}`
              : cardStatus === "ENDED"
                ? "Ended"
                : "Upcoming";
          const rewardLabel = `${quest.reward_pool % 1 === 0
            ? quest.reward_pool.toFixed(0)
            : quest.reward_pool.toFixed(1)} USDC`;
          const participantsCount = quest.total_participants || 0;
          const participantsLabel = participantsCount.toLocaleString();
          const taskLabel = `${questCount.toLocaleString()} task${questCount === 1 ? "" : "s"}`;
          const dmActionEnabled = hasDmActionEnabled(quest);
          const rewardSystemMeta = (() => {
            if (quest.is_raffle) {
              return { label: "Raffle", icon: "/raffleIcon.png" };
            }
            if (quest.reward_system === "custom") {
              return { label: "Targeted", icon: "/targetedIcon.png" };
            }
            return { label: "FCFS", icon: "/fcfsIcon.png" };
          })();
          const avatarSeed = `${quest.id}:${quest.creator_x_handle || ""}`;
          const hostAvatarSrc = getRandomAvatarSrc(avatarSeed);
          const hostHandle = quest.creator_x_handle?.trim()
            ? `@${quest.creator_x_handle.replace(/^@/, "")}`
            : "@host";
          const calendarRangeCompact = formatQuestCalendarRangeCompact(quest);
          const winnersRewarded = quest.total_claimed ?? 0;
          const winnersTotal = quest.total_users_to_reward ?? 0;
          const winnersFractionLabel = `${winnersRewarded.toLocaleString()}/${winnersTotal.toLocaleString()}`;

          return (
            <div
              key={quest.id}
              className={`group relative flex h-auto flex-col overflow-hidden rounded-[16px] border border-card-border/60 bg-[rgba(255,255,255,0.74)] backdrop-blur-[2px] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(0,0,0,0.14)] dark:border-[rgba(146,164,187,0.14)] dark:bg-[rgba(20,22,26,0.92)] dark:hover:shadow-[0_16px_34px_rgba(0,0,0,0.42)] md:rounded-[20px]
               ${quest.start_date && !hasQuestStarted(quest.start_date)
                  ? "opacity-70 cursor-not-allowed"
                  : openingTaskModalQuestId === quest.id
                    ? "opacity-70 cursor-wait"
                    : verifyingQuestId === quest.id
                      ? "opacity-70 cursor-wait"
                      : "opacity-100 cursor-pointer"
                }`}
              onClick={() => {
                if (
                  openingTaskModalQuestId !== quest.id &&
                  (!quest.start_date || hasQuestStarted(quest.start_date))
                ) {
                  handleQuestCardClick(quest);
                }
              }}
            >
              <div className="px-2.5 pb-2 pt-2.5 md:px-5 md:pt-4">
                <div className="flex flex-wrap items-center gap-1 md:gap-1.5">
                  <div
                    className="inline-flex h-[26px] max-w-full items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#0c121c] shadow-[0_4px_12px_rgba(0,0,0,0.1)] backdrop-blur-xl dark:bg-[#171c23]/90 dark:text-[#e8e9ec] md:h-[30px] md:px-2.5 md:py-1 md:text-[12px]"
                    style={{
                      backgroundColor: badgeSurface,
                      borderColor: badgeBorder,
                    }}
                  >
                    <img
                      src={usdChainIcon(quest.chain || "")}
                      alt="USDC"
                      className="h-[14px] w-[14px] shrink-0 object-contain md:h-[18px] md:w-[18px]"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                    <span className="truncate">{rewardLabel}</span>
                  </div>
                  <div
                    className="inline-flex h-[26px] max-w-full min-w-0 items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none tracking-[0.03em] shadow-[0_4px_12px_rgba(0,0,0,0.1)] backdrop-blur-xl dark:bg-[#171c23]/90 md:h-[30px] md:px-2.5 md:py-1 md:text-[12px]"
                    style={{
                      color: statusMeta.color,
                      backgroundColor: badgeSurface,
                      borderColor: badgeBorder,
                    }}
                  >
                    <span className="truncate">{statusLabel}</span>
                  </div>
                </div>

                <h3 className="mt-2.5 line-clamp-2 font-sans text-[13px] font-semibold leading-snug text-[#121822] dark:text-[#e8e9ec] md:mt-3 md:text-[17px] md:leading-[1.35]">
                  {truncateText(quest.title, 72)}
                </h3>

                <div className="mt-2 flex min-w-0 items-center gap-2 text-[11px] text-[#394353] dark:text-[#8e929b] md:mt-2.5 md:text-[13px]">
                  <span className="shrink-0 text-[#647187] dark:text-[#9aa3b2]">
                    Hosted by
                  </span>
                  <img
                    src={hostAvatarSrc}
                    alt=""
                    className="h-5 w-5 shrink-0 rounded-full border border-black/[0.08] object-cover dark:border-white/[0.12] md:h-6 md:w-6"
                    loading="lazy"
                  />
                  <span className="min-w-0 truncate font-medium text-[#121822] dark:text-[#e8e9ec]">
                    {hostHandle}
                  </span>
                </div>

                <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5 md:mt-2.5 md:gap-2">
                  {calendarRangeCompact ? (
                    <span className="text-[11px] leading-snug text-[#394353] dark:text-[#8e929b] md:text-[13px]">
                      {calendarRangeCompact}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center rounded-[10px] border border-black/10 bg-white/88 px-2 py-0.5 text-[11px] font-medium leading-none text-[#0c121c] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec] md:rounded-[12px] md:px-3 md:py-1 md:text-[13px]">
                    {taskLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-[10px] border border-black/10 bg-white/88 px-2 py-0.5 text-[11px] font-medium leading-none text-[#0c121c] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec] md:gap-1.5 md:rounded-[12px] md:px-3 md:py-1 md:text-[13px]">
                    <img
                      src={rewardSystemMeta.icon}
                      alt={rewardSystemMeta.label}
                      className="h-3.5 w-3.5 shrink-0 object-contain md:h-4 md:w-4"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                    {rewardSystemMeta.label}
                  </span>
                  {dmActionEnabled ? (
                    <span
                      className="inline-flex items-center justify-center rounded-[10px] border border-black/10 bg-white/88 px-2 py-0.5 text-[11px] font-medium leading-none text-[#0c121c] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec] md:rounded-[12px] md:px-2.5 md:py-1 md:text-[13px]"
                      title="DM action enabled"
                      aria-label="DM action enabled"
                    >
                      <img
                        src="/icons/checkmark.bubble.fill.svg"
                        alt=""
                        className="h-3.5 w-3.5 object-contain md:h-4 md:w-4"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.08] md:mt-4 md:pt-3.5">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-medium tabular-nums text-[#394353] dark:text-[#8e929b] md:text-xs">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 shrink-0 text-current" aria-hidden />
                      {participantsLabel} participants
                    </span>
                    <span className="text-black/25 dark:text-white/25" aria-hidden>
                      ·
                    </span>
                    <span className="text-[#121822] dark:text-[#e8e9ec]">
                      {winnersFractionLabel} winners
                    </span>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#0c121c] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-[#e8e9ec] md:h-4 md:w-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Infinite Scroll Loading */}
      {hasMore && (
        <div
          ref={observerTarget}
          className="flex items-center justify-center py-4"
        >
          {loading && (
            <Loader2 className="w-6 h-6 animate-spin text-primary-text" />
          )}
        </div>
      )}
    </div>
  );
}
