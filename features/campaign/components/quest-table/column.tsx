import { createColumnHelper } from "@/features/table/utils";
import { Quest } from "@/lib/types";
import { QuestTypeBadge } from "@/features/campaign/components/quest-type-badge";
import { chainIcon, usdChainIcon } from "@/lib/helper";
import type * as Ttable from "@tanstack/react-table";
import {
  Trophy,
  Users,
  Clock,
  AlertTriangle,
  Hourglass,
  ArrowUpRight,
  Loader2,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getTransactionUrl } from "@/lib/utils";
import { getRequiredWalletForChain } from "@/lib/helper";
import { Faceted } from "@/features/table/filter/faceted-filter";
import { GlobalFiltersPopover } from "@/features/table/filter/filter";
import { NumberFilter } from "@/features/table/filter/number-filter";

// Helper functions from index.tsx
const getTimeRemaining = (endDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date();
  const end = new Date(endDate);
  const nowUTC = now.getTime() + offset * 60 * 1000;
  const endUTC = end.getTime();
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

const getTimeUntilStart = (startDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date();
  const start = new Date(startDate);
  const diff = start.getTime() - (now.getTime() + offset * 60 * 1000);
  if (diff <= 0) return null;
  const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor(
    (diff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24),
  );
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (months > 0) return `${months}m ${days}d`;
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
};

const hasQuestStarted = (startDate: string) => {
  const offset = new Date().getTimezoneOffset();
  const now = new Date().getTime() + offset * 60 * 1000;
  const start = new Date(startDate).getTime();
  return now >= start;
};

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
      <span className="text-white font-bold text-[13px]">{initials}</span>
    </div>
  );
};

type QuestTableContext = {
  user: any;
  isUserEligible: (quest: Quest) => boolean;
  getEligibilityReason: (quest: Quest) => string[] | null;
  hasUnderReviewTask: (quest: Quest) => boolean;
  openTaskModal: (quest: Quest) => void;
  verifyingQuestId: string | null;
  openingTaskModalQuestId: string | null;
  isMobile?: boolean;
};

const getQuestStatusBadge = (quest: Quest, context: QuestTableContext) => {
  const {
    user,
    isUserEligible,
    getEligibilityReason,
    hasUnderReviewTask,
    verifyingQuestId,
    openingTaskModalQuestId,
    isMobile = false,
  } = context;

  // Check if quest has started first
  if (quest.start_date && !hasQuestStarted(quest.start_date)) {
    const timeUntilStart = getTimeUntilStart(quest.start_date);
    return (
      <Badge
        className={`bg-green-bg text-green font-medium text-[13px] flex items-center justify-center rounded-full w-fit px-2 py-1 whitespace-nowrap`}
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
              className={`bg-red-bg text-red font-medium text-[13px] flex items-center justify-center rounded-full w-fit px-2 py-1 whitespace-nowrap`}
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

  // Check user's task completion status
  const tasks = quest.tasks || [];
  const normalizedTasks = tasks.map((t) => ({
    ...t,
    user_status: t.user_status || "todo",
  }));
  const userTasks = normalizedTasks;
  const completedTasks = userTasks.filter(
    (task) => task.user_status === "completed",
  );
  const underReviewTasks = userTasks.filter(
    (task) => task.user_status === "under_review",
  );
  const totalTasks = normalizedTasks.length;

  // Condition 2: User has completed all tasks and earned
  if (completedTasks.length === totalTasks && completedTasks.length > 0) {
    const taskWithTokens = completedTasks.find(
      (task) => task.user_tokens_earned && task.user_tokens_earned > 0,
    );
    const actualTokensEarned = taskWithTokens?.user_tokens_earned || 0;
    const rewardAmount =
      quest.user_reward !== undefined && quest.user_reward !== null
        ? quest.user_reward.toFixed(2)
        : actualTokensEarned > 0
          ? (actualTokensEarned / 1e6).toFixed(2)
          : (quest.reward_pool / quest.total_users_to_reward).toFixed(2);
    const taskWithTxHash = completedTasks.find((task) => task.user_tx_hash);

    if (taskWithTxHash?.user_tx_hash) {
      return (
        <Badge
          className={`text-primary-text font-medium text-[13px] flex items-center justify-between rounded-full w-auto px-2 py-1 animate-shining border border-neutral-border cursor-pointer`}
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
      if (quest.is_raffle) {
        return (
          <Badge
            className={`bg-yellow-bg text-yellow font-medium text-[13px] flex items-center justify-center rounded-full w-fit px-2 py-1 whitespace-nowrap`}
          >
            <Hourglass className="w-3 h-3 mr-1 flex-shrink-0" />
            <span className="truncate">Waiting for draw</span>
          </Badge>
        );
      }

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
              className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
            >
              <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
              <span className="truncate">Missed</span>
            </Badge>
          );
        }

        return (
          <Badge
            className={`bg-red text-inverse-text font-medium text-[13px] flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
          >
            <Trophy className="w-3 h-3 mr-1 text-white flex-shrink-0" />
            <span className="truncate">Claim</span>
            <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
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
        className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-center w-fit px-2 py-1 rounded-full cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap`}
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

  // Condition 4: User has completed some tasks but not all
  if (completedTasks.length > 0 && completedTasks.length < totalTasks) {
    const timeInfo =
      quest.start_date && !hasQuestStarted(quest.start_date)
        ? `Starts in ${getTimeUntilStart(quest.start_date)}`
        : quest.status === "active" || quest.status === "draft"
          ? ` ${getTimeRemaining(quest.end_date)} left`
          : "Ended";

    return (
      <div
        className={` ${
          timeInfo == "Ended"
            ? "bg-disabled-bg text-secondary-text "
            : "bg-green-bg text-green"
        } font-medium text-[13px] flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
      >
        <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
        <span className="truncate">{timeInfo}</span>
        {timeInfo !== "Ended" && (
          <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
        )}
      </div>
    );
  }

  // Condition 5: Quest is full or ended
  const isQuestFull = (quest.total_claimed || 0) >= quest.total_users_to_reward;
  const isQuestEnded = (() => {
    const now = new Date();
    const nowISO = now.toISOString().slice(0, 19);
    return quest.end_date < nowISO;
  })();
  if (isQuestFull || isQuestEnded || quest?.status === "completed") {
    return (
      <Badge
        className={`bg-disabled-bg text-secondary-text font-medium text-[13px] flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
      >
        <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
        <span className="truncate">Missed</span>
      </Badge>
    );
  }

  // Condition 6: User is eligible and has not participated
  const timeInfo =
    quest.start_date && !hasQuestStarted(quest.start_date)
      ? `Starts in ${getTimeUntilStart(quest.start_date)}`
      : quest.status === "active" || quest.status === "draft"
        ? ` ${getTimeRemaining(quest.end_date)} left`
        : "Ended";

  return (
    <div
      className={` ${
        timeInfo == "Ended"
          ? "bg-disabled-bg text-secondary-text"
          : "bg-green-bg text-green"
      } font-medium text-[13px] flex items-center justify-center w-fit px-2 py-1 rounded-full whitespace-nowrap`}
    >
      <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
      <span className="truncate">{timeInfo}</span>
      {timeInfo !== "Ended" && (
        <ArrowUpRight className="w-4 h-4 ml-1 flex-shrink-0" />
      )}
    </div>
  );
};

const columnBuilder = createColumnHelper<Quest>();

export function createQuestColumns(context: QuestTableContext) {
  const { user } = context;

  const {
    columns: questColumns,
    mappedSortingState,
    mappedFilterState,
  } = columnBuilder.build([
    columnBuilder.accessorFn((row) => row.title, {
      id: "campaign",
      label: "Campaign Name",
      enableHiding: false,
      header: () => "Campaign Name",
      cell: (props) => {
        const quest = props.row.original;
        const primaryTask =
          quest.tasks && quest.tasks.length > 0 ? quest.tasks[0] : null;

        return (
          <div className="flex items-center gap-3">
            <div className="shrink-0">
              {primaryTask?.profile_image_url ? (
                <img
                  src={primaryTask.profile_image_url}
                  alt={
                    primaryTask.target_author_handle ||
                    primaryTask.task_follow_handle ||
                    "Target Author"
                  }
                  className="size-6 rounded-lg object-cover border border-neutral-border"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                    const fallback = target.nextElementSibling as HTMLElement;
                    if (fallback) {
                      fallback.classList.remove("hidden");
                    }
                  }}
                />
              ) : (
                <span className="flex items-center justify-center size-6">
                  {generateAvatar(quest.creator_x_handle)}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 truncate">{quest.title}</div>
          </div>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.reward_system, {
      id: "reward_type",
      label: "Reward Type",
      header: () => "Reward Type",
      cell: (props) => {
        const quest = props.row.original;
        return (
          <QuestTypeBadge
            className="py-0 [&>img]:size-[0.9em] [&>*]:text-inherit [&>*]:text-[13px] [&>*]:font-normal"
            quest={quest}
          />
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.total_participants || 0, {
      id: "participants",
      label: "Participants",
      sortKey: {
        asc: "participants_asc",
        desc: "participants_desc",
      },
      header: () => {
        return (
          <div className="flex items-center gap-1">
            <Users className="size-[1em] shrink-0" />
            Participants
          </div>
        );
      },
      cell: (props) => {
        return <span className="text-primary-text">{props.getValue()}</span>;
      },
    }),

    columnBuilder.accessorFn(
      (row) => (row.total_claimed || 0) / (row.total_users_to_reward || 0),
      {
        id: "winners",
        label: "Winners",
        sortKey: {
          asc: "claimed_by",
          desc: "claimed_by",
        },
        header: () => {
          return (
            <div className="flex items-center gap-1">
              <Trophy className="size-[1em] shrink-0" />
              Winners
            </div>
          );
        },
        cell: (props) => {
          const quest = props.row.original;
          return (
            <span className="text-primary-text">
              {quest.total_claimed || 0}/{quest.total_users_to_reward}
            </span>
          );
        },
      },
    ),

    columnBuilder.accessorFn((row) => row.chain, {
      id: "chain",
      label: "Chain",
      header: () => "Chain",
      cell: (props) => {
        const quest = props.row.original;
        return (
          <div className="flex items-center gap-1">
            <img
              src={chainIcon(quest.chain || "")}
              alt={quest.chain}
              className="w-4 h-4 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <span className="capitalize">{props.getValue()}</span>
          </div>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.reward_pool, {
      id: "reward",
      label: "Reward",
      sortKey: {
        asc: "reward_amount",
        desc: "reward_amount",
      },
      header: () => {
        return "Reward";
      },
      cell: (props) => {
        const quest = props.row.original;
        return (
          <div className="flex items-center gap-1">
            <img
              src={usdChainIcon(quest.chain || "")}
              alt={quest.chain}
              className="w-4 h-4 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <span>
              {quest.reward_pool % 1 === 0
                ? quest.reward_pool.toFixed(0)
                : quest.reward_pool.toFixed(1)}{" "}
              USDC
            </span>
          </div>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.status, {
      id: "status",
      label: "Status/Action",
      sortKey: {
        asc: "time_left",
        desc: "time_left",
      },
      header: () => "Status/Action",
      cell: (props) => {
        const quest = props.row.original;
        if (!user) {
          return null; // Will be handled by parent component
        }

        const requiredWallet = getRequiredWalletForChain(quest.chain || "");
        const needsWallet = requiredWallet && !user[requiredWallet];

        if (needsWallet) {
          const walletType = requiredWallet === "evm_wallet" ? "EVM" : "Solana";
          return (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="xs"
                    variant="secondary"
                    className="whitespace-nowrap text-[12px]"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                  >
                    Add {walletType} Wallet
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    This campaign requires a {walletType} wallet to participate
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        }

        return (
          <div className="flex items-center justify-start max-w-[160px]">
            {getQuestStatusBadge(quest, context)}
          </div>
        );
      },
    }),
  ]);

  return {
    columns: questColumns,
    mappedSortingState,
    mappedFilterState,
  };
}
