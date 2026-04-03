import z from "zod";
import { TStatusDescriptionVariant } from "../components/task";
import { baseSchema } from "./base";
import { exhaustive } from "@/lib/utils";

// Schema/Validation
export const engagementTaskSchema = baseSchema.extend({
  task_type: z.union([
    z.literal("retweet"),
    z.literal("reply"),
    z.literal("quote_tweet"),
    z.literal("reply_or_quote"),
  ]),
  task_tweet_id: z.string().min(1),
});

export type TEngagementTask = z.infer<typeof engagementTaskSchema>;

type EngagementTaskType = TEngagementTask["task_type"];

const truncateTweetId = (id: string) => id.slice(-8);

export function renderTitle({
  task,
  variant = "long",
}: {
  task: Pick<TEngagementTask, "task_type" | "task_tweet_id">;
  variant?: "short" | "long";
}) {
  const last8 = truncateTweetId(task.task_tweet_id);

  switch (variant) {
    case "short":
      return `Tweet #${last8}`;
    case "long":
      switch (task.task_type) {
        case "retweet":
          return `Retweet tweet #${last8}`;
        case "reply":
          return `Reply to tweet #${last8}`;
        case "quote_tweet":
          return `Quote tweet #${last8}`;
        case "reply_or_quote":
          return `Reply or Quote tweet #${last8}`;
        default:
          return exhaustive(task.task_type);
      }
    default:
      return exhaustive(variant);
  }
}

export const renderStatus = ({
  task,
  variant,
}: {
  task: Pick<TEngagementTask, "task_type">;
  variant: TStatusDescriptionVariant;
}) => {
  const taskType = task.task_type;

  switch (variant) {
    case "todo":
      switch (taskType) {
        case "retweet":
          return "Retweet";
        case "reply":
          return "Reply";
        case "quote_tweet":
          return "Quote Tweet";
        case "reply_or_quote":
          return "Reply or Quote";
        default:
          return exhaustive(taskType);
      }

    case "completed":
      switch (taskType) {
        case "retweet":
          return "Retweeted";
        case "reply":
          return "Replied";
        case "quote_tweet":
          return "Quoted";
        case "reply_or_quote":
          return "Replied or Quoted";
        default:
          return exhaustive(taskType);
      }

    case "failure":
      switch (taskType) {
        case "retweet":
          return "We couldn't verify your retweet";
        case "reply":
          return "We couldn't verify your reply";
        case "quote_tweet":
          return "We couldn't verify your quote tweet";
        case "reply_or_quote":
          return "We couldn't verify your reply or quote";
        default:
          return exhaustive(taskType);
      }

    default:
      return exhaustive(variant);
  }
};

export function renderDesc({
  task,
  variant = "short",
}: {
  task: Pick<TEngagementTask, "task_type">;
  variant?: "short" | "long";
}) {
  const taskType = task.task_type;

  switch (variant) {
    case "short":
      switch (taskType) {
        case "retweet":
          return "Retweet this post";
        case "reply":
          return "Reply to this post";
        case "quote_tweet":
          return "Quote this post";
        case "reply_or_quote":
          return "Reply or quote this post";
        default:
          return exhaustive(taskType);
      }
    case "long":
      switch (taskType) {
        case "retweet":
          return "Retweet the post linked below";
        case "reply":
          return "Join the conversation by replying to the tweet below";
        case "quote_tweet":
          return "Quote the post with your comment";
        case "reply_or_quote":
          return "Reply to or quote the post below";
        default:
          return exhaustive(taskType);
      }
    default:
      return exhaustive(variant);
  }
}
