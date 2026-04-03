import z from "zod";
import { TStatusDescriptionVariant } from "../components/task";
import { baseSchema } from "./base";
import { exhaustive } from "@/lib/utils";

export const xdmTaskSchema = baseSchema.extend({
  task_type: z.literal("x_dm"),
  task_xdm_target_handle: z.union([
    z.string().trim().min(1),
    z.array(z.string().trim().min(1)).min(1),
  ]),
});

export type TXdmTask = z.infer<typeof xdmTaskSchema>;

const getTargetSummary = (target: TXdmTask["task_xdm_target_handle"]) => {
  if (typeof target === "string") {
    return target.replace(/^@+/, "");
  }

  const normalizedTargets = target
    .map((handle) => handle.replace(/^@+/, ""))
    .filter((handle) => handle.length > 0);

  if (normalizedTargets.length <= 1) {
    return normalizedTargets[0] || "";
  }

  return `${normalizedTargets[0]} +${normalizedTargets.length - 1} more`;
};

export function renderTitle({
  task,
  variant = "long",
}: {
  task: Pick<TXdmTask, "task_xdm_target_handle">;
  variant?: "short" | "long";
}) {
  switch (variant) {
    case "short":
      return "𝕏 DM";
    case "long":
      return `Send 𝕏 DM to @${getTargetSummary(task.task_xdm_target_handle)}`;
    default:
      return exhaustive(variant);
  }
}

export const renderStatus = ({
  variant,
}: {
  task: Pick<TXdmTask, "task_xdm_target_handle">;
  variant: TStatusDescriptionVariant;
}) => {
  switch (variant) {
    case "todo":
      return "Send 𝕏 DM";
    case "completed":
      return "𝕏 DM Verified";
    case "failure":
      return "We couldn't verify your 𝕏 DM yet";
    default:
      return exhaustive(variant);
  }
};

export function renderDesc({
  variant = "short",
}: {
  task: Pick<TXdmTask, "task_xdm_target_handle">;
  variant?: "short" | "long";
}) {
  switch (variant) {
    case "short":
      return "Send a DM on 𝕏";
    case "long":
      return "Send the required DM on 𝕏 and submit for verification";
    default:
      return exhaustive(variant);
  }
}
