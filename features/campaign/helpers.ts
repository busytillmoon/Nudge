import { calculateTotalWithFee, getServiceFeeLabel, MIN_REWARD_PER_TASK, MIN_REWARD_PER_WINNER } from "@/lib/constants";
import { daysDiff, hoursDiff } from "@/lib/date.utils";
import { TCampaign } from "./schema";

const getDynamicMinRewardPerUser = (taskCount: number): number => {
  if (taskCount <= 0) return MIN_REWARD_PER_WINNER;
  if (taskCount <= 2) return MIN_REWARD_PER_WINNER;
  const perTaskTotal = MIN_REWARD_PER_TASK * taskCount;
  return Math.max(MIN_REWARD_PER_WINNER, perTaskTotal);
};

const getRewardPerWinner = (campaign: Pick<TCampaign, "reward_pool" | "total_users_to_reward">) => {
  const { reward_pool, total_users_to_reward } = campaign;

  const rewardPerWinner = reward_pool / total_users_to_reward;

  return rewardPerWinner;
}

const getRewardPerDay = (campaign: Pick<TCampaign, "start_date" | "end_date" | "reward_pool">) => {
  const dDays = daysDiff(campaign.start_date, campaign.end_date);

  const rewardPerDay = Number(campaign.reward_pool) / dDays
  return rewardPerDay;
}

const getRewardPerHours = (campaign: Pick<TCampaign, "start_date" | "end_date" | "reward_pool">) => {
  const dHours = hoursDiff(campaign.start_date, campaign.end_date);

  const rewardPerHour = Number(campaign.reward_pool) / dHours
  return rewardPerHour;
}

const getTaskTypeKey = (task: Record<string, unknown>) => {
  const tweetType =
    task.task_tweet_hashtag ? "hashtag"
      : task.task_tweet_cashtag ? "cashtag"
        : task.task_tweet_handle ? "handle"
          : task.task_tweet_website ? "website"
            : task.task_image_required ? "image"
              : undefined;

  /** 
   * For tweet types, use task_type + tweetType (e.g., "tweet_hashtag")
   * For simple types (follow, retweet, reply, quote_tweet), use task_type directly
   */
  if (task.task_type === "tweet" && tweetType) {
    return `${task.task_type}_${tweetType}`
  }

  if (task.task_type === "custom") {
    return "custom";
  }

  return task.task_type as string;
}

export { calculateTotalWithFee, getDynamicMinRewardPerUser, getRewardPerWinner, getRewardPerDay, getRewardPerHours, getServiceFeeLabel, getTaskTypeKey };
