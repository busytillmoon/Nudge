import z from "zod";
import { TStatusDescriptionVariant } from "../components/task";
import { baseSchema } from "./base";
import { exhaustive } from "@/lib/utils";

// Schema/Validation
export const telegramJoinTaskSchema = baseSchema.extend({
  task_type: z.literal("join_telegram_group"),
  task_join_tg_url: z.string().trim().min(1),
});

export type TTelegramJoinTask = z.infer<typeof telegramJoinTaskSchema>;

export function renderTitle({
  task,
  variant = "long",
}: {
  task: Pick<TTelegramJoinTask, "task_join_tg_url">;
  variant?: "short" | "long";
}) {
  switch (variant) {
    case "short":
      return "Telegram Group";
    case "long":
      return "Join Telegram Group";
    default:
      return exhaustive(variant);
  }
}

export const renderStatus = ({
  task,
  variant,
}: {
  task: Pick<TTelegramJoinTask, "task_join_tg_url">;
  variant: TStatusDescriptionVariant;
}) => {
  switch (variant) {
    case "todo":
      return "Join Telegram";
    case "completed":
      return "Joined Telegram";
    case "failure":
      return "We couldn't verify you joining the Telegram group";
    default:
      return exhaustive(variant);
  }
};

export function renderDesc({
  task,
  variant = "short",
}: {
  task: Pick<TTelegramJoinTask, "task_join_tg_url">;
  variant?: "short" | "long";
}) {
  switch (variant) {
    case "short":
      return "Join Telegram group";
    case "long":
      return "Join the Telegram group linked below";
    default:
      return exhaustive(variant);
  }
}
