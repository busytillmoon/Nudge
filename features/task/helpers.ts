import { z } from "zod";
import {
  engagementTaskSchema,
  TTask,
  tweetTaskSchema,
  TEngagementTask,
  TTweetTask,
} from "./domain";
import { ResultData } from "@/app/studio/campaigns/[questId]/-components/tabs/CampaignResultsTab";
import { exhaustive } from "@/lib/utils";

export function getIsAtaMissing(quest: any) {
  const isMissingAtaBackendFlag = Array.isArray(quest?.tasks)
    ? quest.tasks.some((t: any) => t?.user_status === "missingATA")
    : quest?.user_status === "missingATA";

  return isMissingAtaBackendFlag;
}

export function isRetweetReplyQuoteTask(
  task: TTask,
): task is TEngagementTask {
  return engagementTaskSchema.safeParse(task).success;
}

export function isTweetTask(task: TTask): task is TTweetTask {
  return tweetTaskSchema.safeParse(task).success;
}

export function getUserTokensEarned(user: ResultData) {
  return user.tasks.reduce((max, task) => {
    const earned = task.user_tokens_earned || task.tokens_earned || 0;
    return earned > max ? earned : max;
  }, 0);
}

export function renderTaskType(task_type: TTask["task_type"]) {
  switch (task_type) {
    case "follow":
      return "Follow";
    case "tweet":
      return "Tweet";
    case "reply":
      return "Reply";
    case "quote_tweet":
      return "Quote";
    case "reply_or_quote":
      return "Reply or Quite";
    case "retweet":
      return "Retweet";
    case "join_telegram_group":
      return "Join Telegram Group";
    case "x_dm":
      return "Send 𝕏 DM";
    case "custom":
      return "Custom Task";
    default:
      exhaustive(task_type);
  }
}

export function getIntentUrl(task: TTask) {
  const { task_type, target_author_handle, task_tweet_id } = task;

  const targetHandle =
    "task_follow_handle" in task
      ? task.task_follow_handle
      : target_author_handle;

  // Remove @ symbol if present in handle and ensure we have a valid handle
  const cleanHandle = targetHandle ? targetHandle.replace("@", "").trim() : "";

  switch (task_type) {
    case "follow":
      // Enhanced follow intent with better fallback
      if (!cleanHandle) {
        console.warn("No target handle found for follow task:", task);
        return "https://x.com";
      }
      return `https://x.com/intent/follow?screen_name=${cleanHandle}`;

    case "tweet":
      // Enhanced tweet intent with comprehensive pre-filling
      let tweetText = "";

      // Add cashtag if specified (with $ prefix)
      if (task.task_type === "tweet" && task.task_tweet_cashtag) {
        const cashtag = task.task_tweet_cashtag.startsWith("$")
          ? task.task_tweet_cashtag
          : `$${task.task_tweet_cashtag}`;
        tweetText += `${cashtag} `;
      }

      // Add hashtag if specified (with # prefix)
      if (task.task_type === "tweet" && task.task_tweet_hashtag) {
        const hashtag = task.task_tweet_hashtag.startsWith("#")
          ? task.task_tweet_hashtag
          : `#${task.task_tweet_hashtag}`;
        tweetText += `${hashtag} `;
      }

      // Add handle mention if specified (with @ prefix)
      if (task.task_type === "tweet" && task.task_tweet_handle) {
        const handle = task.task_tweet_handle.startsWith("@")
          ? task.task_tweet_handle
          : `@${task.task_tweet_handle}`;
        tweetText += `${handle} `;
      }

      // Add website if specified
      if (task.task_type === "tweet" && task.task_tweet_website) {
        tweetText += `${task.task_tweet_website} `;
      }

      // Add target handle mention if no other specific content
      if (!tweetText.trim() && cleanHandle) {
        const handle = cleanHandle.startsWith("@")
          ? cleanHandle
          : `@${cleanHandle}`;
        tweetText += `${handle} `;
      }

      // Add some context to make tweets more engaging
      if (tweetText.trim()) {
        tweetText += "🚀";
      }

      const encodedText = encodeURIComponent(tweetText.trim());
      return `https://x.com/intent/tweet?text=${encodedText}`;

    case "retweet":
      // Enhanced retweet intent with better error handling
      if (!task_tweet_id) {
        console.warn("No tweet ID found for retweet task:", task);
        // Fallback to target profile if available
        return cleanHandle ? `https://x.com/${cleanHandle}` : "https://x.com";
      }
      return `https://x.com/intent/retweet?tweet_id=${task_tweet_id}`;

    case "reply":
      // Enhanced reply intent with pre-filled text
      if (!task_tweet_id) {
        console.warn("No tweet ID found for reply task:", task);
        return cleanHandle ? `https://x.com/${cleanHandle}` : "https://x.com";
      }

      // Pre-fill reply with engaging content
      let replyText = "Great post! ";
      if (task.task_tweet_hashtag) {
        replyText += `#${task.task_tweet_hashtag.replace("#", "")} `;
      }
      if (task.task_tweet_cashtag) {
        replyText += `$${task.task_tweet_cashtag.replace("$", "")} `;
      }
      replyText += "🚀";

      const encodedReplyText = encodeURIComponent(replyText.trim());
      return `https://x.com/intent/tweet?in_reply_to=${task_tweet_id}&text=${encodedReplyText}`;

    case "quote_tweet":
      // Enhanced quote tweet intent with better text construction
      if (!task_tweet_id) {
        console.warn("No tweet ID found for quote tweet task:", task);
        return cleanHandle
          ? `https://x.com/intent/tweet?text=@${cleanHandle}`
          : "https://x.com";
      }

      // Create engaging quote tweet text
      let quoteText = "";
      quoteText += `{Share your thoughts about this post}`;

      if (task.task_tweet_hashtag) {
        quoteText += `#${task.task_tweet_hashtag.replace("#", "")} `;
      }
      if (task.task_tweet_cashtag) {
        quoteText += `$${task.task_tweet_cashtag.replace("$", "")} `;
      }
      quoteText += "🚀";

      const encodedQuoteText = encodeURIComponent(quoteText.trim());
      return `https://x.com/intent/tweet?text=${encodedQuoteText}&url=https://x.com/i/status/${task_tweet_id}`;
    case "x_dm":
      return "https://x.com/messages";
    case "join_telegram_group":
      // Telegram: use join URL if available, else X home
      return "task_join_tg_url" in task && task.task_join_tg_url
        ? task.task_join_tg_url
        : "https://x.com";

    case "custom":
      // Custom tasks have no default X intent
      return "https://x.com";

    default:
      // Fallback to X home
      return "https://x.com";
  }
}
