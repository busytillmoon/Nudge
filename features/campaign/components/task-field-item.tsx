import { useIsMobile } from "@/hooks/use-mobile";
import { TASK_TYPES } from "@/lib/types";
import { MessageSquareIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import { getTaskTypeKey } from "@/features/campaign/helpers";

function TasksFieldItem({ task: _task }: { task: Record<string, unknown> }) {
  const task = _task as any;
  const taskTypeKey = getTaskTypeKey(task)

  const taskInfo =
    TASK_TYPES[taskTypeKey as keyof typeof TASK_TYPES];

  const Icon = taskInfo?.icon || MessageSquareIcon;

  const isMobile = useIsMobile();
  const isTaskValid = false;

  return (
    <li
      className={`flex items-center justify-between rounded-lg border transition-all hover:scale-[1.01] ${isMobile ? "p-2.5" : "p-3"
        } ${isTaskValid
          ? "bg-[#23262E] border-[#2D313A] hover:border-red/50"
          : "bg-red-900/20 border-red-text/40"
        }`}
    >
      <div
        className={`flex items-center ${isMobile
          ? "space-x-2"
          : "space-x-2.5"
          }`}
      >
        <div
          className={`p-1.5 rounded-md ${isTaskValid
            ? "bg-red/10"
            : "bg-red-500/10"
            }`}
        >
          <Icon
            className={`${isMobile
              ? "w-3.5 h-3.5"
              : "w-4 h-4"
              } ${isTaskValid
                ? "text-red"
                : "text-red-text"
              }`}
          />
        </div>
        <div
          className={`flex ${isMobile
            ? "flex-col gap-1"
            : "items-center gap-2"
            }`}
        >
          <span
            className={`text-light-secondary font-medium ${isMobile
              ? "text-xs"
              : "text-sm"
              }`}
          >
            {taskInfo?.label || task.task_type as string}
            {":"}
          </span>
          <span
            className={`font-mono text-light-primary bg-light-primary/10 rounded-md ${isMobile
              ? "px-1.5 py-0.5 text-xs"
              : "px-2 py-0.5 text-xs"
              }`}
          >
            {(() => {
              let primaryDetail = "";
              let description =
                task.task_description ||
                "";

              if (
                task.task_type ===
                "follow"
              ) {
                primaryDetail =
                  task.task_follow_handle ||
                  "";
              } else if (
                task.task_type ===
                "retweet" ||
                task.task_type ===
                "reply" ||
                task.task_type ===
                "quote_tweet"
              ) {
                primaryDetail =
                  task.task_tweet_id
                    ? `#${task.task_tweet_id}`
                    : "";
              } else if (
                task.task_type === "tweet"
              ) {
                if (
                  task.task_image_required
                ) {
                  primaryDetail =
                    "Image Post";
                } else if (
                  task.task_tweet_hashtag
                ) {
                  primaryDetail = `${task.task_tweet_hashtag}`;
                } else if (
                  task.task_tweet_cashtag
                ) {
                  primaryDetail = `${task.task_tweet_cashtag}`;
                } else if (
                  task.task_tweet_handle
                ) {
                  primaryDetail = `@${task.task_tweet_handle}`;
                } else if (
                  task.task_tweet_website
                ) {
                  primaryDetail =
                    task.task_tweet_website;
                }
              } else if (
                task.task_type === "join_telegram_group"
              ) {
                primaryDetail = task.task_join_tg_url || task.task_join_tg || "Telegram Group/Channel";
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
              }

              const countSuffix =
                task.task_count &&
                  task.task_count > 1
                  ? ` (${task.task_count}x)`
                  : "";

              if (primaryDetail) {
                if (description) {
                  return `${primaryDetail}${countSuffix} - ${description}`;
                } else {
                  return `${primaryDetail}${countSuffix}`;
                }
              } else if (description) {
                return description as string;
              }

              return "Task details missing";
            })()}
          </span>
        </div>
        {!isTaskValid && (
          <span
            className={`text-red-500 bg-red-500/10 rounded ${isMobile
              ? "text-xs px-1 py-0.5"
              : "text-xs px-2 py-1"
              }`}
          >
            Invalid
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            // setEditingTaskIndex(index);
            // setIsModalOpen(true);
          }}
          className={`text-light-tertiary hover:text-red transition-all rounded-lg hover:bg-red/10 border border-transparent hover:border-red/30 ${isMobile ? "p-1.5" : "p-2"
            }`}
          title="Edit task"
        >
          <PencilIcon
            className={`${isMobile
              ? "w-3 h-3"
              : "w-3.5 h-3.5"
              }`}
          />
        </button>
        <button
          type="button"
          onClick={() =>
            void 0 // handleRemoveTask(index)
          }
          className={`text-light-tertiary hover:text-red-500 transition-all rounded-lg hover:bg-red-500/10 border border-transparent hover:border-red-500/30 ${isMobile ? "p-1.5" : "p-2"
            }`}
          title="Delete task"
        >
          <Trash2Icon
            className={`${isMobile
              ? "w-3 h-3"
              : "w-3.5 h-3.5"
              }`}
          />
        </button>
      </div>
    </li>
  )
}

export { TasksFieldItem }
