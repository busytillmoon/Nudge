import { ResultData } from "@/app/studio/campaigns/[questId]/-components/tabs/CampaignResultsTab";
import { cn } from "@/lib/utils";
import { CheckIcon, HourglassIcon, SquarePenIcon } from "@/components/icons";
import { TTask } from "../domain";
import { QuestTask } from "@/lib/types";

export function getOverallStatus(user: ResultData) {
  const completedTasks = user.tasks.filter(
    (task) => task.task_status === "completed",
  );
  const underReviewTasks = user.tasks.filter(
    (task) =>
      task.task_status === "under_review" || task.task_status === "underreview",
  );
  const todoTasks = user.tasks.filter((task) => task.task_status === "todo");

  if (completedTasks.length === user.tasks.length) {
    return "completed" as const;
  } else if (underReviewTasks.length > 0) {
    return "under_review" as const;
  } else if (todoTasks.length > 0) {
    return "in_progress" as const;
  }
  return "todo" as const;
}

const renderStatus = (status?: ResultData["tasks"][number]["task_status"]) => {
  const colorClassName = cn(
    "bg-transparent text-secondary-text border-neutral-border",
    status === "completed" && "bg-green-bg text-green border-green",
    status === "todo" && "bg-blue-bg text-blue-text border-primary-border",
    status &&
      ["under_review", "underreview", "in_progress"].includes(status) &&
      "bg-yellow-bg text-yellow border-yellow",
  );

  if (!status) {
    return {
      colorClassName: colorClassName,
      label: "-",
      tooltip: "NA",
    };
  }

  switch (status) {
    case "completed":
      return {
        colorClassName: colorClassName,
        label: "Done",
        tooltip: "Completed",
      };

    case "under_review":
    case "underreview":
    case "in_progress":
      return {
        colorClassName: colorClassName,
        label: "WIP",
        tooltip: "Work In Progress",
      };

    case "todo":
      return {
        colorClassName: colorClassName,
        label: "Todo",
        tooltip: "Todo",
      };

    default:
      return {
        colorClassName: colorClassName,
        label: "-",
        tooltip: "NA",
      };
  }
};

/**
 *
 * @description
 * - use `text-size` tw class to control the size of icon with `variant="icon"`
 * - use `renderStatus` to get more control over render.
 * - use `renderStatus` to get human readable version of `taskResult.task_status` value
 */
export function StatusLabel({
  taskStatus,
  variant = "label",
  className,
}: {
  className?: string;
  taskStatus?: ResultData["tasks"][number]["task_status"];
  variant?: "label" | "icon";
}) {
  const mappedStatus = renderStatus(taskStatus);
  const { colorClassName } = mappedStatus;

  if (!taskStatus || mappedStatus.label === "-") {
    return (
      <span
        className={cn(
          "text-xs px-2 py-1 rounded-full font-medium bg-gray-500 text-gray-400 border border-gray-500 text-center",
          className,
        )}
      >
        {mappedStatus.label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "text-xs leading-3 px-2 py-1 rounded-full font-medium text-center border-1/2 flex items-center min-w-0",
        colorClassName,
        className,
      )}
    >
      {variant === "label" ? (
        <span className="capitalize truncate">{mappedStatus.label}</span>
      ) : variant === "icon" ? (
        <span className="shrink-0">
          {taskStatus === "completed" ? (
            <CheckIcon className="size-[1em]" />
          ) : ["under_review", "underreview", "in_progress"].includes(
              taskStatus,
            ) ? (
            <HourglassIcon className="size-[1em]" />
          ) : taskStatus === "todo" ? (
            <SquarePenIcon className="size-[1em]" />
          ) : (
            "*"
          )}
        </span>
      ) : null}
    </span>
  );
}

/**
 *
 * @description
 * Wrapper over `renderStatus` to provide `renderStatus(...).tooltip` as simple ReactNode
 * - use `renderStatus` to get more control over render.
 * - use `renderStatus` to get human readable version of `taskResult.task_status`'s abbreviation value
 */
export function StatusAbbrFullform({
  taskStatus,
}: {
  taskStatus?: ResultData["tasks"][number]["task_status"];
}) {
  const { tooltip } = renderStatus(taskStatus);

  return tooltip;
}

type TStatusDescriptionVariant = "completed" | "todo";

type TStatusDescription<
  Keys extends ResultData["tasks"][number]["task_status"],
> = {
  [k in Keys]: string;
};

export function renderStatusDescription(
  taskType: TTask["task_type"],
  questTask?: Pick<QuestTask, "task_follow_handle">,
): TStatusDescription<TStatusDescriptionVariant> {
  switch (taskType) {
    case "follow":
      return {
        todo: `Follow: @${questTask?.task_follow_handle}`,
        completed: `Followed: @${questTask?.task_follow_handle}`,
      };

    case "retweet":
      return {
        todo: "Retweet",
        completed: "Retweeted",
      };

    case "quote_tweet":
      return {
        todo: "Quote Tweet",
        completed: "Quoted Tweet",
      };

    case "tweet":
      return {
        todo: "Tweet",
        completed: "Tweeted",
      };

    case "reply":
      return {
        todo: "Reply",
        completed: "Replied",
      };

    case "reply_or_quote":
      return {
        todo: "Reply or Quote Tweet",
        completed: "Replied or Quoted Tweet",
      };
    case "x_dm":
      return {
        todo: "Send 𝕏 DM",
        completed: "𝕏 DM Sent",
      };

    default:
      return {
        todo: `Task ${taskType} To do`,
        completed: `Task ${taskType} Completed`,
      };
  }
}

export function StatusDescription({
  taskType,
  questTask,
  variant = "completed",
}: {
  taskType: TTask["task_type"];
  questTask?: Pick<QuestTask, "task_follow_handle">;
  variant?: TStatusDescriptionVariant;
}) {
  const desc = renderStatusDescription(taskType, questTask);

  return <span>{desc[variant]}</span>;
}
