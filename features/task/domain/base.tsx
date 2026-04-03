import { ReactNode } from "react";
import { z } from "zod";
import { CUSTOM_TASK_EXPECTED_TYPE_VALUES } from "@/lib/custom-task-fields";

export const baseSchema = z.object({
  // Optional in form state before task is persisted by backend.
  task_id: z.string().min(1).optional(),
  task_type: z.union([
    z.literal("follow"),
    z.literal("tweet"),
    z.literal("retweet"),
    z.literal("reply"),
    z.literal("quote_tweet"),
    z.literal("reply_or_quote"),
    z.literal("join_telegram_group"),
    z.literal("x_dm"),
    z.literal("custom"),
  ]),
  // Optional for task types that don't rely on tweet IDs.
  task_tweet_id: z.string().optional(),
  task_tweet_cashtag: z.string().optional(),
  task_tweet_hashtag: z.string().optional(),
  task_tweet_handle: z.string().optional(),
  task_tweet_website: z.string().optional(),
  task_join_tg: z.string().optional(),
  task_join_tg_url: z.string().optional(),
  task_xdm_target_handle: z.union([z.string(), z.array(z.string())]).optional(),
  task_xdm_guidelines: z.string().optional(),
  task_xdm_verification_mode: z
    .union([z.literal("platform_only"), z.literal("platform_or_external")])
    .optional(),
  task_xdm_sender_x_id: z.number().optional(),
  task_count: z.number().optional(),
  task_description: z.string().optional(),
  task_image_required: z.boolean().optional(),
  target_author_handle: z.string().optional(),
  profile_image_url: z.string().optional(),
  user_status: z
    .union([
      z.literal("todo"),
      z.literal("under_review"),
      z.literal("completed"),
      z.literal("rejected"),
      z.literal("missingATA"),
      z.literal("pending"),
    ])
    .optional(),
  criteria: z.any().optional(), //TaskCriteria[],
  task_title: z.string().optional(),
  task_subtitle: z.string().optional(),
  required_fields: z
    .array(
      z.object({
        field_id: z.coerce.number().int().positive(),
        field_title: z.string(),
        field_subtitle: z.string().optional(),
        doc_link: z.string().optional(),
        expected_type: z.enum(CUSTOM_TASK_EXPECTED_TYPE_VALUES),
      })
    )
    .optional(),
  user_tx_hash: z.string().optional(),
  user_tokens_earned: z.number().optional(),
  verification_result: z.any().optional(),
});

/**
 * @description
 * TProps — component-specific props (e.g. { task: Pick<TFollowXAcc, "task_follow_handle"> })
 * TRenderArgs — what gets passed into the render callback (e.g. { handle: string })
 * Usage would look like:
 * const Title: RenderableFn<
 *   { task: Pick<TFollowXAcc, "task_follow_handle"> },
 *   { handle: string }
 * > = ({ task, render }) => { ... };
 */
export type RenderFC<
  TProps extends Record<string, unknown> = {},
  TRenderProps extends Record<string, unknown> = {},
> = (
  props: TProps & { render?: (props: TRenderProps) => ReactNode },
) => ReactNode;
