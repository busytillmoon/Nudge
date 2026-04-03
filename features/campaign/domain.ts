import { formatPlural } from "@/lib/utils";
import { getDynamicMinRewardPerUser, getRewardPerDay, getRewardPerHours, getRewardPerWinner } from "./helpers";
import { TCampaign, TCampaignTask } from "./schema";
import { MIN_REWARD_PER_4HOURS, MIN_REWARD_PER_DAY, MIN_REWARD_POOL } from "@/lib/constants";
import { isCustomTaskExpectedType } from "@/lib/custom-task-fields";

// Validations
type PartialRaffleCamp = Pick<TCampaign, "reward_system" | "reward_pool" | "start_date" | "end_date">

function validateMinPerDayRewardRaffle(campaign: PartialRaffleCamp) {
  if (campaign.reward_system !== "raffle") {
    return true;
  }

  const rewardPerDay = getRewardPerDay(campaign);

  return rewardPerDay >= MIN_REWARD_PER_DAY;
}

function validateMinPer4HhourRewardRaffle(campaign: PartialRaffleCamp) {
  if (campaign.reward_system !== "raffle") {
    return true;
  }

  const rewardPer4Hours = getRewardPerHours(campaign) * 4;

  return rewardPer4Hours >= MIN_REWARD_PER_4HOURS;
}

function validateMinRewardRaffle(campaign: PartialRaffleCamp) {
  if (campaign.reward_system !== "raffle") {
    return true;
  }

  const rewardPerDay = getRewardPerDay(campaign);

  return rewardPerDay >= MIN_REWARD_PER_DAY;
}

function validateMinRewardPerWinner(campaign: Pick<TCampaign, "reward_pool" | "total_users_to_reward" | "tasks">) {
  const { tasks } = campaign;

  const rewardPerWinner = getRewardPerWinner(campaign);

  const minPerUser = getDynamicMinRewardPerUser(tasks.length);

  return rewardPerWinner >= minPerUser;
}

function validateTask(task: TCampaignTask) {
  const taskType = (task as { task_type?: string }).task_type;

  if (taskType === "follow") {
    return (
      !!task.task_follow_handle &&
      task.task_follow_handle.trim()
        .length > 0
    );
  } else if (
    taskType === "retweet" ||
    taskType === "reply" ||
    taskType === "quote_tweet" ||
    taskType === "reply_or_quote"
  ) {
    return (
      !!task.task_tweet_id &&
      task.task_tweet_id.trim().length >
      0
    );
  } else if (taskType === "tweet") {
    // Image-required tweet: validate description only
    if (task.task_image_required) {
      return (
        typeof task.task_description ===
        "string" &&
        task.task_description.trim()
          .length > 0
      );
    }

    // Other tweet tasks: require count and specific field
    if (
      !task.task_count ||
      task.task_count <= 0
    )
      return false;

    if (task.task_tweet_hashtag) {
      return (
        task.task_tweet_hashtag.trim()
          .length > 0
      );
    }
    if (task.task_tweet_cashtag) {
      return (
        task.task_tweet_cashtag.trim()
          .length > 0
      );
    }
    if (task.task_tweet_handle) {
      return (
        task.task_tweet_handle.trim()
          .length > 0
      );
    }
    if (task.task_tweet_website) {
      return (
        task.task_tweet_website.trim()
          .length > 0
      );
    }

    return true;
  } else if (taskType === "join_telegram_group") {
    // Validate both ID and URL are present and valid
    const hasId = !!task.task_join_tg && task.task_join_tg.trim().length > 0;
    const hasUrl = !!task.task_join_tg_url && task.task_join_tg_url.trim().length > 0;
    const isValidId = hasId && task.task_join_tg && /^-?\d+$/.test(task.task_join_tg.trim());
    const isValidUrl = hasUrl && task.task_join_tg_url && task.task_join_tg_url.trim().startsWith("https://t.me/");
    return isValidId && isValidUrl;
  } else if (taskType === "custom") {
    const hasTitle =
      typeof task.task_title === "string" &&
      task.task_title.trim().length > 0;
    const requiredFields = Array.isArray((task as any).task_custom_config?.required_fields)
      ? (task as any).task_custom_config.required_fields
      : task.required_fields;
    const hasValidFields =
      Array.isArray(requiredFields) &&
      requiredFields.length >= 1 &&
      requiredFields.every(
        (f) =>
          Number.isInteger(f.field_id) &&
          f.field_id > 0 &&
          f.field_title?.trim().length > 0 &&
          f.expected_type &&
          isCustomTaskExpectedType(f.expected_type)
      );
    return hasTitle && hasValidFields;
  }

  return true;
}

// Errors
const ERROR_MIN_REWARD_RAFFLE = `Min Reward per day must be atleast \$${MIN_REWARD_PER_DAY}/day.`
const ERROR_BRIEF_INVALID_TASKS = (invalidTasksLength: number) => `⚠️ ${invalidTasksLength} task(s) have validation issues. Please fix them to continue.`

// Errors
const ERROR_MIN_PER_DAY_REWARD_RAFFLE = `Min Reward per day must be atleast \$${MIN_REWARD_PER_DAY}/day.`
const ERROR_MIN_PER_4HOURS_REWARD_RAFFLE = `Min Reward per 4 hours must be atleast \$${MIN_REWARD_PER_4HOURS}/4 hours.`
const ERROR_MIN_REWARD_POOL = () => `Minimum reward pool is $ ${MIN_REWARD_POOL}`

const ERROR_BRIEF_MIN_REWARD_PER_DAY_RAFFLE = (campaignDays: number) => `⚠️ Reward per day is too low. It must be at least \$${(MIN_REWARD_PER_DAY * campaignDays).toFixed(2)} based on ${formatPlural(campaignDays, "day")} (min ${MIN_REWARD_PER_DAY.toFixed(2)} per day).`
const ERROR_BRIEF_MIN_REWARD_PER_4HOURS_RAFFLE = (campaignHours: number) => `⚠️ Reward per 4 hours is too low. It must be at least \$${(MIN_REWARD_PER_4HOURS * Math.ceil(campaignHours / 4)).toFixed(2)} based on ${formatPlural(Math.ceil(campaignHours), "hour")} (min ${MIN_REWARD_PER_4HOURS.toFixed(2)} per 4 hours).`
const ERROR_BRIEF_MIN_REWARD_PER_WINNER = (tasks: unknown[] = []) => `⚠️ Reward per user is too low. It must be at least \$${getDynamicMinRewardPerUser(tasks.length).toFixed(2)} based on ${formatPlural(tasks.length, "task")} (min $0.2 per user and $0.1 per task).`

export {
  validateMinPer4HhourRewardRaffle,
  validateMinPerDayRewardRaffle,
  ERROR_MIN_PER_DAY_REWARD_RAFFLE,
  ERROR_MIN_PER_4HOURS_REWARD_RAFFLE,
  ERROR_BRIEF_MIN_REWARD_PER_4HOURS_RAFFLE,
  ERROR_MIN_REWARD_RAFFLE,
  ERROR_MIN_REWARD_POOL,
  ERROR_BRIEF_MIN_REWARD_PER_DAY_RAFFLE,
  ERROR_BRIEF_MIN_REWARD_PER_WINNER,
  ERROR_BRIEF_INVALID_TASKS,
  MIN_REWARD_PER_DAY,
  validateMinRewardRaffle,
  validateMinRewardPerWinner,
  validateTask,
};
