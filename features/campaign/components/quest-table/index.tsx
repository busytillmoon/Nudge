"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { Quest, QuestTask } from "@/lib/types";
import { getTransactionUrl } from "@/lib/utils";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronRight,
  Frown,
  Loader2,
  Trophy,
  Gift,
  Timer,
  Clock,
  AlertTriangle,
  Hourglass,
  Users,
} from "@/components/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import {
  getRequiredWalletForChain,
  truncateText,
  chainIcon,
  usdChainIcon,
} from "@/lib/helper";
import { QuestTypeBadge } from "@/features/campaign/components/quest-type-badge";
import { useWalletDialog } from "@/contexts/WalletDialogContext";
import { useToast } from "@/hooks/use-toast";
import { createQuestColumns } from "./column";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { AppliedFilterRow } from "@/features/table/filter/filter";
import type * as Ttable from "@tanstack/react-table";
import { useObserver } from "@/hooks/use-observer";
import { createFilterValue, isFilterValue } from "@/features/table/utils";
import * as XFollowTask from "@/features/task/domain/follow-task";
import { EngagementTask } from "@/features/task/domain/index";

// Countdown timer component for raffle quests
const RaffleCountdown = ({ endDate }: { endDate: string }) => {
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    const updateTimer = () => {
      // Use the same time logic as the existing getTimeRemaining function
      const offset = new Date().getTimezoneOffset();
      const now = new Date();
      const end = new Date(endDate);

      // Ensure both dates are treated as UTC for accurate comparison
      const nowUTC = now.getTime() + offset * 60 * 1000;
      const endUTC = end.getTime(); // endDate is already UTC

      const diff = endUTC - nowUTC;

      if (diff <= 0) {
        setTimeLeft("Ended");
        return;
      }

      const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
      const days = Math.floor(
        (diff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24),
      );
      const hours = Math.floor(
        (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
      );
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (months > 0) {
        setTimeLeft(`${months}m ${days}d`);
      } else if (days > 0) {
        setTimeLeft(`${days}d ${hours}h`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m`);
      } else if (minutes > 0) {
        setTimeLeft(`${minutes}m ${seconds}s`);
      } else {
        setTimeLeft(`${seconds}s`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [endDate]);

  return (
    <div className="flex items-center gap-1 text-xs text-orange-400">
      <Timer className="w-3 h-3" />
      <span className="font-mono">{timeLeft}</span>
    </div>
  );
};

interface QuestsTableProps {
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
    borderColor: "border-neutral-border",
  },
  tweet: {
    icon: null,
    label: "Tweet",
    color: "text-yellow",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
  },
  retweet: {
    icon: null,
    label: "Retweet",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
  },
  reply: {
    icon: null,
    label: "Reply",
    color: "text-tertiary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
  },
  quote_tweet: {
    icon: null,
    label: "Quote",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
  },
  reply_or_quote: {
    icon: null,
    label: "Reply or Quote",
    color: "text-primary-text",
    bgColor: "bg-primary-bg",
    borderColor: "border-neutral-border",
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
};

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

  if (months > 0) return `${months}m ${days}d`;
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
};

// Check if quest has started
const hasQuestStarted = (startDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date().getTime() + offset * 60 * 1000;
  const start = new Date(startDate).getTime();
  return now >= start;
};

// Helper function to generate task description
const generateTaskDescription = (tasks: QuestTask[], creatorHandle: string) => {
  if (!tasks || tasks.length === 0) return "No tasks";

  const primaryTask = tasks[0];
  const taskType = primaryTask.task_type;

  let description = "";

  switch (taskType) {
    case "follow":
      description = XFollowTask.renderDesc({
        task: primaryTask,
        variant: "short",
      });
      break;
    case "tweet":
      // Check if this is an image-required tweet first
      if (primaryTask.task_image_required && primaryTask.task_description) {
        description = `Tweet with image: ${primaryTask.task_description.substring(
          0,
          50,
        )}${primaryTask.task_description.length > 50 ? "..." : ""}`;
      } else if (
        primaryTask.task_type === "tweet" &&
        primaryTask.task_tweet_hashtag
      ) {
        description = `Tweet with #${primaryTask.task_tweet_hashtag}`;
        if (primaryTask.task_description) {
          description += ` about ${primaryTask.task_description}`;
        }
      } else if (
        primaryTask.task_type === "tweet" &&
        primaryTask.task_tweet_cashtag
      ) {
        description = `Tweet with $${primaryTask.task_tweet_cashtag}`;
        if (primaryTask.task_description) {
          description += ` about ${primaryTask.task_description}`;
        }
      } else if (
        primaryTask.task_type === "tweet" &&
        primaryTask.task_tweet_handle
      ) {
        description = `Tweet mentioning @${primaryTask.task_tweet_handle}`;
        if (primaryTask.task_description) {
          description += ` about ${primaryTask.task_description}`;
        }
      } else if (
        primaryTask.task_type === "tweet" &&
        primaryTask.task_tweet_website
      ) {
        description = `Tweet with ${primaryTask.task_tweet_website}`;
        if (primaryTask.task_description) {
          description += ` about ${primaryTask.task_description}`;
        }
      } else {
        description = "Create a Tweet";
      }
      break;
    case "retweet":
    case "reply":
    case "quote_tweet":
    case "reply_or_quote":
      description = EngagementTask.renderDesc({
        task: { task_type: taskType },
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

// Generate avatar with initials
const generateAvatar = (handle: string) => {
  const initials = handle.slice(0, 2).toUpperCase();
  const colors = [
    "bg-gradient-to-br from-green-text to-light-primary",
    "bg-gradient-to-br from-light-primary to-accent-tertiary",
    "bg-gradient-to-br from-accent-tertiary to-accent-quaternary",
    "bg-gradient-to-br from-light-primary to-accent-secondary",
    "bg-gradient-to-br from-yellow-text to-light-primary",
    "bg-gradient-to-br from-accent-secondary to-accent-tertiary",
  ];
  const colorIndex = handle.length % colors.length;

  return (
    <div
      className={`w-10 h-10 rounded-lg ${colors[colorIndex]} flex items-center justify-center shadow-lg`}
    >
      <span className="text-white font-bold text-sm">{initials}</span>
    </div>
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
        className={`bg-green-bg text-green font-medium text-xs flex items-center justify-center rounded-full w-fit px-2 py-1 whitespace-nowrap`}
      >
        <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
        <span className="truncate">
          {isMobile
            ? `Starts ${timeUntilStart}`
            : `Starts in ${timeUntilStart}`}
        </span>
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
              className={`bg-red-bg text-red font-medium text-xs flex items-center justify-center rounded-full w-fit px-2 py-1 whitespace-nowrap`}
            >
              <AlertTriangle className="w-4 h-4 mr-1 flex-shrink-0" />
              <span className="truncate">Not eligible</span>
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
          className={`text-primary-text font-medium text-xs flex items-center justify-between rounded-full w-auto px-2 py-1 animate-shining border border-neutral-border cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            const transactionUrl = getTransactionUrl(
              quest.chain || "",
              taskWithTxHash?.user_tx_hash || "",
            );
            window.open(transactionUrl, "_blank");
          }}
        >
          <Trophy className="w-3 h-3 mr-1 text-green flex-shrink-0" />
          <span className="truncate">
            +{Number(rewardAmount).toFixed(2)} USDC
          </span>
          <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
        </Badge>
      );
    } else {
      // For raffle quests, show "Waiting for draw" when all tasks completed but no tx hash
      if (quest.is_raffle) {
        return (
          <Badge
            className={`bg-yellow-bg text-yellow font-medium text-xs flex items-center justify-center rounded-full w-fit px-2 py-1 whitespace-nowrap`}
          >
            <Hourglass className="w-3 h-3 mr-1 flex-shrink-0" />
            <span className="truncate">Waiting for draw</span>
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
              className={`bg-disabled-bg text-secondary-text font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
            >
              <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
              <span className="truncate">Missed</span>
            </Badge>
          );
        }

        return (
          <Badge
            className={`bg-red text-inverse-text font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
          >
            <Trophy className="w-3 h-3 mr-1 text-white flex-shrink-0" />
            <span className="truncate">Claim</span>
            <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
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
            className={`bg-disabled-bg text-secondary-text font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
          >
            <span className="truncate">No Rewards Left</span>
            <Frown className="w-3 h-3 ml-1 text-white flex-shrink-0" />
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
        size={"xs"}
        disabled={isVerifying}
        className={`bg-disabled-bg text-secondary-text font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap`}
      >
        {isVerifying ? (
          <>
            <Loader2 className="w-4 h-4 mr-1 animate-spin flex-shrink-0" />
            <span className="truncate">Checking...</span>
          </>
        ) : (
          <>
            <span className="truncate">
              {isMobile ? "Check" : "Check Progress"}
            </span>
            <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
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
          } font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
      >
        <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
        <span className="truncate">{timeInfo}</span>
        {timeInfo !== "Ended" && (
          <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
        )}
      </div>
    );
  }

  // Check if quest is full or ended (only if user hasn't participated)
  const isQuestFull = (quest.total_claimed || 0) >= quest.total_users_to_reward;
  const isQuestEnded = (() => {
    const now = new Date();
    const nowISO = now.toISOString().slice(0, 19);
    return quest.end_date < nowISO;
  })();
  // Condition 5: Quest is full or ended (only for users who haven't participated)
  if (isQuestFull || isQuestEnded || quest?.status === "completed") {
    return (
      <Badge
        className={`bg-disabled-bg text-secondary-text font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
      >
        <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
        <span className="truncate">Missed</span>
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
        } font-medium text-xs flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
    >
      <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
      <span className="truncate">{timeInfo}</span>
      {timeInfo !== "Ended" && (
        <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
      )}
    </div>
  );
};

export function QuestsTable({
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
}: QuestsTableProps) {
  const loadMoreRef = useRef<HTMLLIElement>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const router = useRouter();
  const { openWalletDialog } = useWalletDialog();

  const [sort, setSort] = useState<Ttable.SortingState>([]);
  const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

  // Create column context
  const { columns, mappedSortingState, mappedFilterState } = useMemo(
    () =>
      createQuestColumns({
        user,
        isUserEligible,
        getEligibilityReason,
        hasUnderReviewTask,
        openTaskModal,
        verifyingQuestId,
        openingTaskModalQuestId,
        isMobile: false,
      }),
    [
      user,
      isUserEligible,
      getEligibilityReason,
      hasUnderReviewTask,
      openTaskModal,
      verifyingQuestId,
      openingTaskModalQuestId,
    ],
  );

  const numberCamparison = [
    "number-less-than",
    "number-equals",
    "number-greater-than",
  ];

  const FILTER_OPTS = [
    "reward_type:equals",
    ...numberCamparison.map((type) => "participants:" + type),
    ...numberCamparison.map((type) => "winners:" + type),
    ...numberCamparison.map((type) => "reward:" + type),
    "chain:equals",
    "status:equals",
  ] as const;

  // Sync sorting with parent component
  useEffect(() => {
    const sortState = mappedSortingState(sort);
    handleSort(
      sortState as "reward_amount" | "claimed_by" | "time_left" | null,
    );
  }, [sort, mappedSortingState, handleSort]);

  const searchParams = useSearchParams();
  const derivedFilter = (() => {
    const filterState: Ttable.ColumnFiltersState = [];
    FILTER_OPTS.forEach((id) => {
      const [extractedId, type] = id.split(":") as [string, string];
      const param = searchParams.get(id);

      if (param) {
        filterState.push({
          id: extractedId,
          value: createFilterValue({ type: type as any, value: [param] }),
        });
      }
    });

    return filterState;
  })();

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());

    FILTER_OPTS.forEach((id) => {
      params.delete(id);
    });

    filter.forEach(({ id, value }) => {
      if (isFilterValue(value)) {
        params.set(id + ":" + value.type, value.value.toString());
      }
    });

    router.replace(`${pathname}?${params.toString()}`);
  }, [filter]);

  const table = useReactTable({
    columns,
    data: quests,
    manualSorting: true,
    manualFiltering: true,
    state: {
      sorting: sort,
      columnFilters: derivedFilter,
    },
    onSortingChange: setSort,
    onColumnFiltersChange: setFilter,
  });

  useObserver(loadMoreRef, () => {
    if (!loading && hasMore) {
      onLoadMore();
    }
  });

  // Function to handle quest row click for navigation
  const handleQuestRowClick = (quest: Quest) => {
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

  const observerTarget = useRef<HTMLDivElement>(null);

  const isInitialLoading = loading && quests.length === 0;
  const isEmpty = quests.length === 0;

  const getCanNavigate = (quest: Quest) => {
    return (
      openingTaskModalQuestId !== quest.id &&
      (!quest.start_date || hasQuestStarted(quest.start_date)) &&
      verifyingQuestId !== quest.id
    );
  };

  if (isMobile) {
    return (
      <div className="space-y-4">
        {/* Mobile Status Filter */}
        {/* {!isMobile && <div className="flex items-center gap-2 mb-4">
          <span className="text-sm font-medium text-tertiary-text">Status</span>
          <div className="flex gap-2">
            <Button
              
              variant="outline"
              className="bg-white text-black hover:bg-gray-100 text-xs px-3 py-1 rounded-lg"
            >
              All
            </Button>
            <Button
              
              variant="outline"
              className="bg-transparent text-tertiary-text hover:text-primary-text border-neutral-border text-xs px-3 py-1 rounded-lg"
            >
              Active
            </Button>
            <Button
              
              variant="outline"
              className="bg-transparent text-tertiary-text hover:text-primary-text border-neutral-border text-xs px-3 py-1 rounded-lg"
            >
              Completed
            </Button>
          </div>
        </div>} */}

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3 text-primary-text">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-lg font-medium">Loading quests...</span>
            </div>
          </div>
        )}

        {!loading &&
          quests.map((quest, index) => {
            const primaryTask =
              quest.tasks && quest.tasks.length > 0 ? quest.tasks[0] : null;
            const isQuestFull =
              (quest.total_claimed || 0) >= quest.total_users_to_reward;
            const claimedPercentage =
              quest.total_users_to_reward > 0
                ? ((quest.total_claimed || 0) / quest.total_users_to_reward) *
                100
                : 0;

            return (
              <div
                key={quest.id}
                className={`bg-secondary-bg rounded-xl p-4 border border-neutral-border ${quest.start_date && !hasQuestStarted(quest.start_date)
                  ? "opacity-70 cursor-not-allowed"
                  : openingTaskModalQuestId === quest.id
                    ? "opacity-70 bg-secondary-bg cursor-wait"
                    : verifyingQuestId === quest.id
                      ? "opacity-70 bg-tertiary-bg cursor-wait"
                      : "opacity-100 hover:bg-tertiary-bg hover:border-primary-border cursor-pointer transition-all duration-200 group"
                  }`}
                onClick={() => {
                  if (!quest.is_user_eligible) {
                    toast({
                      title: "Not Eligible",
                      description:
                        "You are not eligible to participate in this quest",
                    });
                    return;
                  }
                  if (
                    openingTaskModalQuestId !== quest.id &&
                    (!quest.start_date || hasQuestStarted(quest.start_date))
                  ) {
                    handleQuestRowClick(quest);
                  }
                }}
              >
                {/* Header Section */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {/* Eligibility Warning Badge */}
                    {quest.is_user_eligible === false && (
                      <Badge
                        className="bg-yellow-bg border-yellow text-yellow hover:bg-yellow-bg font-medium text-xs"
                        variant="outline"
                      >
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Not Eligible
                      </Badge>
                    )}
                    {/* Avatar/Icon */}
                    <div className="flex-shrink-0">
                      {primaryTask && primaryTask.profile_image_url ? (
                        <img
                          src={primaryTask.profile_image_url}
                          alt={
                            primaryTask.target_author_handle ||
                            primaryTask.task_follow_handle ||
                            "Target Author"
                          }
                          className="w-10 h-10 rounded-lg object-cover border border-neutral-border"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = "none";
                            target.nextElementSibling?.classList.remove(
                              "hidden",
                            );
                          }}
                        />
                      ) : (
                        generateAvatar(quest.creator_x_handle)
                      )}
                    </div>

                    {/* Quest Title and Description */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-primary-text truncate group-hover:text-primary-text transition-colors duration-200 flex items-center gap-2">
                          {truncateText(quest.title, 30)}
                          <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-primary-text" />
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 mb-1">
                        <QuestTypeBadge quest={quest} />
                        {quest.chain && (
                          <img
                            src={chainIcon(quest.chain)}
                            alt={quest.chain}
                            className="w-4 h-4 object-contain rounded-full"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-secondary-text" />
                          <span className="text-xs text-tertiary-text">
                            {quest.total_participants || 0}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-secondary-text" />
                          <span className="text-xs text-tertiary-text">
                            {quest.total_claimed || 0}/
                            {quest.total_users_to_reward}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <img
                            src={usdChainIcon(quest.chain || "")}
                            alt={quest.chain}
                            className="w-3 h-3 object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <span className="text-xs font-semibold text-primary-text">
                            {quest.reward_pool % 1 === 0
                              ? quest.reward_pool.toFixed(0)
                              : quest.reward_pool.toFixed(1)}{" "}
                            USDC
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="flex-shrink-0">
                    {!user ? (
                      <Button

                        className="bg-primary-bg hover:bg-secondary-bg text-inverse-text text-xs font-medium px-3 py-1.5 rounded-lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          login();
                        }}
                        disabled={isProcessing}
                      >
                        {isProcessing ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          "Participate"
                        )}
                      </Button>
                    ) : (
                      (() => {
                        const requiredWallet = getRequiredWalletForChain(
                          quest.chain || "",
                        );
                        const needsWallet =
                          requiredWallet && !user[requiredWallet];

                        if (needsWallet) {
                          const walletType =
                            requiredWallet === "evm_wallet" ? "EVM" : "Solana";
                          return (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button

                                    onClick={(e) => {
                                      e.stopPropagation();
                                      router.push("/add-wallets");
                                    }}
                                    className="bg-primary-bg hover:bg-secondary-bg text-inverse-text font-medium text-[12px] flex items-center justify-between px-2 py-1 rounded-sm"
                                  >
                                    Add {walletType} Wallet
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>
                                    This campaign requires a {walletType} wallet
                                    to participate
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          );
                        }

                        return getQuestStatusBadge(
                          quest,
                          user,
                          isUserEligible,
                          getEligibilityReason,
                          hasUnderReviewTask,
                          openTaskModal,
                          verifyingQuestId,
                          openingTaskModalQuestId,
                          true, // isMobile
                        );
                      })()
                    )}
                  </div>
                </div>
              </div>
            );
          })}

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
  return (
    <>
      {/* TODO: Remove after demo */}
      {(false as boolean) && (
        <Table.ActionBar
          table={table}
          globalFilterView={<AppliedFilterRow table={table} />}
        />
      )}

      <Table.Container
        className="h-full max-h-[calc(100vh-275px)]"
        headerCellClassName="text-[13px]"
        bodyCellClassName="text-[13px]"
        // defaultColumnTemplate="344px 160px 1fr 1fr 84px 128px 1fr"
        defaultColumnTemplate="344px 160px 1fr 1fr 1fr 1fr 1fr"
        table={table}
        isLoading={isInitialLoading}
        error={undefined}
        hasMore={!isInitialLoading && hasMore}
        loadMoreRef={loadMoreRef}
        spacer={false}
        onRowClick={(quest) => {
          if (!quest.is_user_eligible) {
            toast({
              title: "Not Eligible",
              description: "You are not eligible to participate in this quest",
            });
            return;
          }

          const canNavigate = getCanNavigate(quest);
          if (canNavigate) {
            handleQuestRowClick(quest);
          }
        }}
      >
        {isEmpty && !isInitialLoading ? (
          <li className="col-span-full pt-8 pb-12 flex items-center justify-center text-[13px] text-tertiary-text">
            Nothing here yet
          </li>
        ) : null}
      </Table.Container>
    </>
  );
}
