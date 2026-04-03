import z from "zod";
import { TStatusDescriptionVariant } from "../components/task";
import { baseSchema } from "./base";
import { exhaustive } from "@/lib/utils";
import { CUSTOM_TASK_EXPECTED_TYPE_VALUES } from "@/lib/custom-task-fields";

const requiredFieldSchema = z.object({
  field_id: z.coerce.number().int().positive(),
  field_title: z.string().min(1),
  field_subtitle: z.string().optional(),
  doc_link: z.string().optional(),
  expected_type: z.enum(CUSTOM_TASK_EXPECTED_TYPE_VALUES),
});

// Schema/Validation
// task_id and task_tweet_id optional to support unsaved tasks in form state and API responses
export const customTaskSchema = baseSchema.extend({
  task_type: z.literal("custom"),
  task_id: z.string().min(1).optional(),
  task_tweet_id: z.string().optional(),
  task_title: z.string().min(1),
  // Kept for backward compatibility with existing persisted tasks.
  task_subtitle: z.string().optional(),
  required_fields: z.array(requiredFieldSchema).min(1),
});

export type TCustomTask = z.infer<typeof customTaskSchema>;

export function renderTitle({
  task,
  variant = "long",
}: {
  task: Pick<TCustomTask, "task_title">;
  variant?: "short" | "long";
}) {
  switch (variant) {
    case "short":
      return "Custom Task";
    case "long":
      const title = task.task_title || "";
      return title.length > 50 ? `${title.slice(0, 50)}...` : title || "Custom Task";
    default:
      return exhaustive(variant);
  }
}

export const renderStatus = ({
  variant,
}: {
  task: Pick<TCustomTask, "task_title">;
  variant: TStatusDescriptionVariant;
}) => {
  switch (variant) {
    case "todo":
      return "Complete Questionnaire";
    case "completed":
      return "Completed";
    case "failure":
      return "We couldn't verify your submission";
    default:
      return exhaustive(variant);
  }
};

export function renderDesc({
  task,
  variant = "short",
}: {
  task: Pick<TCustomTask, "task_title" | "task_description" | "task_subtitle">;
  variant?: "short" | "long";
}) {
  switch (variant) {
    case "short":
      return task.task_title || "Complete the custom task";
    case "long":
      return (
        task.task_description ||
        task.task_subtitle ||
        task.task_title ||
        "Complete the requirements listed below"
      );
    default:
      return exhaustive(variant);
  }
}
