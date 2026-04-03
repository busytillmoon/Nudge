import { validateTask } from "@/features/campaign/domain";
import { getTaskTypeKey } from "@/features/campaign/helpers";
import { TCampaign } from "@/features/campaign/schema";
import { isDateLessThan } from "@/lib/date.utils";
import { TASK_TYPES } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MessageSquareIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import { useFormContext, useWatch } from "react-hook-form";

type TaskItemProps = {
  index: number;
  reward_system: TCampaign["reward_system"] | undefined;
  task: any;
  setEditingTaskIndex: (value: number | null) => void;
  setIsModalOpen: (value: boolean) => void;
  handleRemoveTask: (index: number) => void;
  isUpdateAction?: boolean;
};

function TaskFieldItem({
  index,
  reward_system,
  task,
  setEditingTaskIndex,
  setIsModalOpen,
  handleRemoveTask,
  isUpdateAction,
}: TaskItemProps) {
  const form = useFormContext<TCampaign>();

  const [start_date] = useWatch({
    name: ["start_date"],
    control: form.control,
  });

  const taskTypeKey = getTaskTypeKey(task);
  const taskInfo = TASK_TYPES[taskTypeKey as keyof typeof TASK_TYPES];

  const isTaskValid = validateTask(task);
  const hasCampaignStarted = isDateLessThan(start_date, new Date());

  const canEdit = (() => {
    if (isUpdateAction && hasCampaignStarted && reward_system === "first_come")
      return false;

    return true;
  })();

  const canDelete = (() => {
    if (isUpdateAction && hasCampaignStarted && reward_system === "first_come")
      return false;
    if (isUpdateAction && hasCampaignStarted && reward_system === "raffle")
      return false;

    return true;
  })();

  const Icon = taskInfo?.icon || MessageSquareIcon; // Fallback icon

  return (
    <li
      className={cn(
        "flex items-center justify-between rounded-lg border transition-all hover:scale-[1.01] p-2.5 md:p-3",
        "bg-secondary-bg border-subtle-border hover:border-red",
        "md:bg-secondary-bg md:border-red"
      )}
    >
      <div className={`flex items-center space-x-2 md:space-x-2.5`}>
        <div
          className={cn("p-1.5 rounded-md bg-primary-bg", !isTaskValid && "bg-primary-bg")}
        >
          <Icon
            className={cn(
              "w-3.5 h-3.5 md:w-4 md:h-4 text-primary-text",
              !isTaskValid && "text-primary-text"
            )}
          />
        </div>
        <div className="flex flex-col md:flex-row gap-1 md:items-center md:gap-2">
          <span
            className={`text-secondary-text font-medium text-xs md:text-sm`}
          >
            {taskInfo?.label || task.task_type}:
          </span>
          <span
            className={`font-mono text-primary-text bg-tertiary-bg rounded-md px-1.5 py-0.5 text-xs md:px-2 md:py-0.5 md:text-xs`}
          >
            {(() => {
              let primaryDetail = "";
              let description = task.task_description || "";

              if (task.task_type === "follow") {
                primaryDetail = task.task_follow_handle || "";
              } else if (
                task.task_type === "retweet" ||
                task.task_type === "reply" ||
                task.task_type === "quote_tweet" ||
                task.task_type === "reply_or_quote"
              ) {
                primaryDetail = task.task_tweet_id
                  ? `#${task.task_tweet_id}`
                  : "";
              } else if (task.task_type === "tweet") {
                if (task.task_image_required) {
                  primaryDetail = "Image Post";
                } else if (task.task_tweet_hashtag) {
                  primaryDetail = `${task.task_tweet_hashtag}`;
                } else if (task.task_tweet_cashtag) {
                  primaryDetail = `${task.task_tweet_cashtag}`;
                } else if (task.task_tweet_handle) {
                  primaryDetail = `@${task.task_tweet_handle}`;
                } else if (task.task_tweet_website) {
                  primaryDetail = task.task_tweet_website;
                }
              } else if (task.task_type === "join_telegram_group") {
                primaryDetail = task.task_join_tg_url || task.task_join_tg || "";
              } else if (task.task_type === "x_dm") {
                if (Array.isArray(task.task_xdm_target_handle)) {
                  const cleanedTargets = task.task_xdm_target_handle
                    .map((handle: string) => String(handle || "").replace(/^@+/, ""))
                    .filter((handle: string) => handle.length > 0);
                  if (cleanedTargets.length > 0) {
                    primaryDetail =
                      cleanedTargets.length > 1
                        ? `@${cleanedTargets[0]} +${cleanedTargets.length - 1} more`
                        : `@${cleanedTargets[0]}`;
                  } else {
                    primaryDetail = "";
                  }
                } else {
                  primaryDetail = task.task_xdm_target_handle
                    ? `@${String(task.task_xdm_target_handle).replace(/^@+/, "")}`
                    : "";
                }
              } else if (task.task_type === "custom") {
                primaryDetail = task.task_title || "Custom task";
                const fieldCount = Array.isArray(
                  task.task_custom_config?.required_fields
                )
                  ? task.task_custom_config.required_fields.length
                  : task.required_fields?.length ?? 0;
                if (fieldCount > 0) {
                  return `${primaryDetail} (${fieldCount} field${fieldCount > 1 ? "s" : ""})`;
                }
                return primaryDetail || "Custom task";
              }

              const countSuffix =
                task.task_count && task.task_count > 1
                  ? ` (${task.task_count}x)`
                  : "";

              if (primaryDetail) {
                if (description) {
                  return `${primaryDetail}${countSuffix} - ${description}`;
                } else {
                  return `${primaryDetail}${countSuffix}`;
                }
              } else if (description) {
                return description;
              }

              return "Task details missing";
            })()}
          </span>
        </div>

        {!isTaskValid && (
          <span
            className={cn(
              "text-red bg-red rounded text-xs px-1 py-0.5",
              "md:text-xs md:px-2 md:py-1"
            )}
          >
            Invalid
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          className={cn(
            `text-tertiary-text hover:text-red transition-all rounded-lg hover:bg-red border border-transparent hover:border-red p-1.5 md:p-2`,
            "disabled:cursor-not-allowed disabled:text-tertiary-text"
          )}
          title="Edit task"
          type="button"
          disabled={!canEdit}
          onClick={() => {
            setEditingTaskIndex(index);
            setIsModalOpen(true);
          }}
        >
          <PencilIcon className="w-3 h-3 md:w-3.5 md:h-3.5" />
        </button>

        <button
          className={cn(
            `text-tertiary-text hover:text-red transition-all rounded-lg hover:bg-red border border-transparent hover:border-red p-1.5 md:p-2`,
            "disabled:cursor-not-allowed disabled:text-tertiary-text"
          )}
          type="button"
          title="Delete task"
          onClick={() => handleRemoveTask(index)}
          disabled={!canDelete}
        >
          <Trash2Icon className={`w-3 h-3 md:w-3.5 md:h-3.5`} />
        </button>
      </div>
    </li>
  );
}

export { TaskFieldItem };
