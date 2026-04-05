import { MIN_REWARD_POOL } from "@/lib/constants";
import {
  CUSTOM_TASK_EXPECTED_TYPE_VALUES,
  isCustomTaskExpectedType,
} from "@/lib/custom-task-fields";
import { isValidXHandle } from "@/lib/x-handle";
import z from "zod";
import { ERROR_MIN_REWARD_POOL } from "./domain";

// Quest-level criteria (includes location and account age)
const questCriteriaSchema = z.object({
  quest_id: z.string().optional(),
  criteria: z.enum(["min_followers", "min_smart_followers", "location", "account_created_at"]),
});

const eligibleKolListEntrySchema = z.union([
  z.string(),
  z.object({
    handle: z.string(),
    profile_image_url: z.string().optional(),
    name: z.string().optional(),
  }),
]);

const requiredFieldSchema = z.object({
  field_id: z.coerce
    .number()
    .int("Field ID must be an integer")
    .positive("Field ID must be a positive number"),
  field_title: z.string().min(1, "Field title is required"),
  field_subtitle: z.string().optional(),
  doc_link: z.string().optional(),
  expected_type: z.enum(CUSTOM_TASK_EXPECTED_TYPE_VALUES),
});

const taskSchema = z
  .object({
    task_id: z.string().optional(),
    task_follow_handle: z.string().optional(),
    task_type: z.enum(["follow", "tweet", "retweet", "reply", "quote_tweet", "reply_or_quote", "join_telegram_group", "custom"], {
      required_error: "Task type is required",
    }),
    task_tweet_id: z.string().optional(),
    task_tweet_cashtag: z.string().optional(), // changed cashtag,hashtag, tweet_handle to optional from nullable
    task_tweet_hashtag: z.string().optional(),
    task_tweet_handle: z.string().optional(),
    task_tweet_website: z.string().optional(),
    task_join_tg: z.string().optional(),
    task_join_tg_url: z.string().optional(),
    task_count: z.number().optional(),
    task_description: z.string().optional(),
    task_image_required: z.boolean().optional(),
    task_title: z.string().optional(),
    task_subtitle: z.string().optional(),
    required_fields: z.array(requiredFieldSchema).optional(),
    task_custom_config: z
      .object({
        required_fields: z.array(requiredFieldSchema).optional(),
      })
      .passthrough()
      .optional(),
    criteria: z.array(questCriteriaSchema).optional(),
  })
  .refine(
    (data) => {
      if (data.task_type === "follow") {
        return (
          data.task_follow_handle && data.task_follow_handle.trim().length > 0
        );
      } else if (
        data.task_type === "tweet" &&
        data.task_image_required === true
      ) {
        return (
          typeof data.task_description === "string" &&
          data.task_description.trim().length > 0
        );
      } else if (data.task_type === "tweet" && data.task_tweet_hashtag) {
        return (
          data.task_tweet_hashtag && data.task_tweet_hashtag.trim().length > 0
        );
      } else if (data.task_type === "tweet" && data.task_tweet_cashtag) {
        return (
          data.task_tweet_cashtag && data.task_tweet_cashtag.trim().length > 0
        );
      } else if (data.task_type === "tweet" && data.task_tweet_handle) {
        return (
          data.task_tweet_handle && data.task_tweet_handle.trim().length > 0
        );
      } else if (data.task_type === "tweet" && data.task_tweet_website) {
        return (
          data.task_tweet_website && data.task_tweet_website.trim().length > 0
        );
      } else if (
        data.task_type === "retweet" ||
        data.task_type === "reply" ||
        data.task_type === "quote_tweet" ||
        data.task_type === "reply_or_quote"
      ) {
        return data.task_tweet_id && data.task_tweet_id.trim().length > 0;
      } else if (data.task_type === "join_telegram_group") {
        // Validate both ID and URL are present
        const hasId = data.task_join_tg && data.task_join_tg.trim().length > 0;
        const hasUrl = data.task_join_tg_url && data.task_join_tg_url.trim().length > 0;
        // Validate ID is numeric (can be negative)
        const isValidId = hasId && data.task_join_tg && /^-?\d+$/.test(data.task_join_tg.trim());
        // Validate URL starts with https://t.me/
        const isValidUrl = hasUrl && data.task_join_tg_url && data.task_join_tg_url.trim().startsWith("https://t.me/");
        return isValidId && isValidUrl;
      } else if (data.task_type === "custom") {
        const hasTitle =
          typeof data.task_title === "string" &&
          data.task_title.trim().length > 0;
        const hasGuidelines =
          (typeof data.task_description === "string" &&
            data.task_description.trim().length > 0) ||
          (typeof data.task_subtitle === "string" &&
            data.task_subtitle.trim().length > 0);
        const requiredFields = Array.isArray(data.task_custom_config?.required_fields)
          ? data.task_custom_config.required_fields
          : data.required_fields;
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
        return hasTitle && hasGuidelines && hasValidFields;
      }

      // Default case - if task type is not recognized, return false
      return false;
    },
    {
      message: "Task details are required based on task type",
      path: ["task_type"],
    }
  );

const campaignSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title must be less than 100 characters"),

  blockchain: z.enum(["base", "solana","hedera-testnet"]).default("base"),

  creator_x_handle: z
    .string()
    .min(1, "Creator's 𝕏 handle is required")
    .refine(
      (handle) => isValidXHandle(handle),
      "Please enter a valid 𝕏 handle"
    ),

  reward_pool: z.coerce
    .number()
    .min(MIN_REWARD_POOL, ERROR_MIN_REWARD_POOL())
    .max(1000000, "Reward pool cannot exceed $1,000,000")
    .default(1),

  total_users_to_reward: z.coerce
    .number()
    .min(1, "Must reward at least one user")
    .max(10000, "Cannot reward more than 10,000 users"),

  start_date: z.string().min(1, "Start date is required"),

  end_date: z.string().min(1, "End date is required"),

  reward_system: z.enum(["first_come", "raffle", "custom"]),

  kolListFile: z.any().optional(),

  kolListData: z
    .array(
      z.object({
        handle: z.string(),
        amount: z.number(),
        profile_image_url: z.string().optional(),
        name: z.string().optional(),
      })
    )
    .optional(),

  eligibility_type: z.enum(["filters", "kol_list"]).optional(),

  is_raffle: z.boolean().default(false).optional(),

  min_followers: z
    .number()
    .min(0)
    .max(10000000, "Follower count cannot exceed 10M")
    .optional(),

  min_smart_followers: z
    .number()
    .min(0)
    .max(10000000, "Smart follower count cannot exceed 10M")
    .optional(),

  is_smart_account: z.boolean().default(false).optional(),

  is_verified_account: z.boolean().default(false).optional(),

  eligibleKolListFile: z.any().optional(),

  eligibleKolListData: z
    .array(eligibleKolListEntrySchema)
    .optional(),

  addons: z
    .object({
      dm_service: z.boolean().default(false),
      dm_reward_per_action: z.number().nullable().optional(),
      dm_dope_points_per_action: z.number().int().nullable().optional(),
      dm_reach_count: z.number().int().min(1).nullable().optional(),
      dm_service_campaign: z
        .object({
          eligibility_type: z.enum(["filters", "kol_list"]).default("filters"),
          min_followers: z
            .number()
            .min(0)
            .max(10000000, "Follower count cannot exceed 10M")
            .optional(),
          min_smart_followers: z
            .number()
            .min(0)
            .max(10000000, "Smart follower count cannot exceed 10M")
            .optional(),
          is_smart_account: z.boolean().default(false).optional(),
          is_verified_account: z.boolean().default(false).optional(),
          eligibleKolListData: z.array(eligibleKolListEntrySchema).optional(),
          target_locations: z
            .array(z.string())
            .min(0)
            .max(10, "Cannot target more than 10 locations")
            .optional(),
          account_age: z
            .number()
            .min(1, "Account age must be at least 1 month")
            .max(120, "Account age cannot exceed 120 months (10 years)")
            .optional(),
        })
        .optional(),
    })
    .optional(),

  // Location-based targeting
  target_locations: z
    .array(z.string())
    .min(0)
    .max(10, "Cannot target more than 10 locations")
    .optional(),

  // Account age targeting (in months)
  account_age: z
    .number()
    .min(1, "Account age must be at least 1 month")
    .max(120, "Account age cannot exceed 120 months (10 years)")
    .optional(),

  tasks: z
    .array(taskSchema)
    .min(1, "At least one task is required")
    .max(20, "Cannot have more than 20 tasks"),

  criteria: z.array(questCriteriaSchema).optional(),
});

type TCampaign = z.infer<typeof campaignSchema>;

type TCampaignTask = z.infer<typeof taskSchema>;

export {
  campaignSchema,
  taskSchema as campaignTaskSchema,
  type TCampaign,
  type TCampaignTask,
};
