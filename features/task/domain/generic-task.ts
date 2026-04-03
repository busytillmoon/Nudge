import { TStatusDescriptionVariant } from "../components/task";
import type { TTask } from "../domain";
import * as FollowTask from "./follow-task";
import * as EngagementTask from "./engagement-task";
import * as TweetTask from "./tweet-task";
import * as TelegramTask from "./telegram-task";
import * as XdmTask from "./xdm-task";
import * as CustomTask from "./custom-task";
import { exhaustive } from "@/lib/utils";

export function renderTitle(
  task: TTask,
  variant: "short" | "long" = "long",
): string {
  switch (task.task_type) {
    case "follow":
      return FollowTask.renderTitle({ task, variant });
    case "retweet":
    case "reply":
    case "quote_tweet":
    case "reply_or_quote":
      return EngagementTask.renderTitle({ task, variant });
    case "tweet":
      return TweetTask.renderTitle({ task, variant });
    case "join_telegram_group":
      return TelegramTask.renderTitle({ task, variant });
    case "x_dm":
      return XdmTask.renderTitle({ task, variant });
    case "custom":
      return CustomTask.renderTitle({ task, variant });
    default:
      return exhaustive(task);
  }
}

export function renderStatus(
  task: TTask,
  variant: TStatusDescriptionVariant,
): string {
  switch (task.task_type) {
    case "follow":
      return FollowTask.renderStatus({ task, variant });
    case "retweet":
    case "reply":
    case "quote_tweet":
    case "reply_or_quote":
      return EngagementTask.renderStatus({ task, variant });
    case "tweet":
      return TweetTask.renderStatus({ task, variant });
    case "join_telegram_group":
      return TelegramTask.renderStatus({ task, variant });
    case "x_dm":
      return XdmTask.renderStatus({ task, variant });
    case "custom":
      return CustomTask.renderStatus({ task, variant });
    default:
      return exhaustive(task);
  }
}

export function renderDesc(
  task: TTask,
  variant: "short" | "long" = "short",
): string {
  switch (task.task_type) {
    case "follow":
      return FollowTask.renderDesc({ task, variant });
    case "retweet":
    case "reply":
    case "quote_tweet":
    case "reply_or_quote":
      return EngagementTask.renderDesc({ task, variant });
    case "tweet":
      return TweetTask.renderDesc({ task, variant });
    case "join_telegram_group":
      return TelegramTask.renderDesc({ task, variant });
    case "x_dm":
      return XdmTask.renderDesc({ task, variant });
    case "custom":
      return CustomTask.renderDesc({ task, variant });
    default:
      return exhaustive(task);
  }
}
