import z from "zod";
import { TStatusDescriptionVariant } from "../components/task";
import { baseSchema } from "./base";
import { exhaustive } from "@/lib/utils";

// Schema/Validation
export const imageTweetTaskSchema = baseSchema.extend({
  task_type: z.literal("tweet"),
  task_image_required: z.literal(true),
  task_description: z.string().min(1),
  task_count: z.number().optional(),
});

export const otherTweetTaskSchema = baseSchema
  .extend({
    task_type: z.literal("tweet"),
    // Omitted in some unsaved form states; treat absence as non-image flow.
    task_image_required: z.literal(false).optional(),
    task_description: z.string().optional(),
    task_count: z.number().min(1),
    task_tweet_hashtag: z.string().trim().min(1).optional(),
    task_tweet_cashtag: z.string().trim().min(1).optional(),
    task_tweet_handle: z.string().trim().min(1).optional(),
    task_tweet_website: z.string().trim().min(1).optional(),
  })
  .refine(
    (data) =>
      !!(
        data.task_tweet_hashtag ||
        data.task_tweet_cashtag ||
        data.task_tweet_handle ||
        data.task_tweet_website
      ),
    {
      message:
        "At least one of hashtag, cashtag, handle, or website must be provided",
      path: [
        "task_tweet_hashtag",
        "task_tweet_cashtag",
        "task_tweet_handle",
        "task_tweet_website",
      ],
    },
  );

export const tweetTaskSchema = z.union([
  imageTweetTaskSchema,
  otherTweetTaskSchema,
]);

export type TTweetTask = z.infer<typeof tweetTaskSchema>;
export type TImageTweetTask = z.infer<typeof imageTweetTaskSchema>;
export type TOtherTweetTask = z.infer<typeof otherTweetTaskSchema>;

// Type guard
export function isImageTweetTask(task: TTweetTask): task is TImageTweetTask {
  return task.task_image_required === true;
}

// Helper to get primary requirement
type RequirementType = "hashtag" | "cashtag" | "handle" | "website";
type Requirement = { type: RequirementType; value: string; formatted: string };

function getPrimaryRequirement(
  task: Pick<
    TOtherTweetTask,
    | "task_tweet_hashtag"
    | "task_tweet_cashtag"
    | "task_tweet_handle"
    | "task_tweet_website"
  >,
): Requirement | null {
  if (task.task_tweet_hashtag) {
    const value = task.task_tweet_hashtag.replace(/^#/, "");
    return { type: "hashtag", value, formatted: `#${value}` };
  }
  if (task.task_tweet_cashtag) {
    const value = task.task_tweet_cashtag.replace(/^\$/, "");
    return { type: "cashtag", value, formatted: `$${value}` };
  }
  if (task.task_tweet_handle) {
    const value = task.task_tweet_handle.replace(/^@/, "");
    return { type: "handle", value, formatted: `@${value}` };
  }
  if (task.task_tweet_website) {
    return {
      type: "website",
      value: task.task_tweet_website,
      formatted: task.task_tweet_website,
    };
  }
  return null;
}

export function renderTitle({
  task,
  variant = "long",
}: {
  task: TTweetTask;
  variant?: "short" | "long";
}) {
  if (isImageTweetTask(task)) {
    switch (variant) {
      case "short":
        return "Image Tweet";
      case "long":
        return "Tweet with image";
      default:
        return exhaustive(variant);
    }
  }

  const requirement = getPrimaryRequirement(task);
  const formatted = requirement?.formatted ?? "Tweet";

  switch (variant) {
    case "short":
      return formatted;
    case "long":
      return `Tweet with ${formatted}`;
    default:
      return exhaustive(variant);
  }
}

export const renderStatus = ({
  task,
  variant,
}: {
  task: TTweetTask;
  variant: TStatusDescriptionVariant;
}) => {
  if (isImageTweetTask(task)) {
    switch (variant) {
      case "todo":
        return "Tweet with image";
      case "completed":
        return "Tweeted with image";
      case "failure":
        return "We couldn't verify your tweet with image";
      default:
        return exhaustive(variant);
    }
  }

  const requirement = getPrimaryRequirement(task);
  const formatted = requirement?.formatted ?? "";

  switch (variant) {
    case "todo":
      return `Tweet: ${formatted}`;
    case "completed":
      return `Tweeted: ${formatted}`;
    case "failure":
      return `We couldn't verify your tweet with ${formatted}`;
    default:
      return exhaustive(variant);
  }
};

export function renderDesc({
  task,
  variant = "short",
}: {
  task: TTweetTask;
  variant?: "short" | "long";
}) {
  if (isImageTweetTask(task)) {
    switch (variant) {
      case "short":
        return "Post tweet with image";
      case "long":
        return `Post a tweet with an image as described: ${task.task_description}`;
      default:
        return exhaustive(variant);
    }
  }

  const requirement = getPrimaryRequirement(task);
  const formatted = requirement?.formatted ?? "";
  const count = task.task_count ?? 1;

  switch (variant) {
    case "short":
      return `Post ${count} tweet${count > 1 ? "s" : ""} with ${formatted}`;
    case "long":
      return `Post minimum ${count} tweet${count > 1 ? "s" : ""} using the ${requirement?.type ?? "requirement"} mentioned`;
    default:
      return exhaustive(variant);
  }
}
