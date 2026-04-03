"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Trophy } from "@/components/icons";
import { XIcon } from "@/public/icons/XIcon";
import React, { useMemo, useState } from "react";
import CustomTaskSubmissionModal from "@/features/campaign/components/custom-task-submission-modal";
import type { QuestTask } from "@/lib/types";
import type { TTask } from "@/features/task/domain";
import { exhaustive } from "@/lib/utils";

type PreviewRequiredField = {
  field_id?: number;
  field_title?: string;
  field_subtitle?: string;
  doc_link?: string;
  expected_type?: string;
};

type PreviewTask = {
  task_id?: string;
  task_type?: string;
  task_title?: string;
  task_subtitle?: string;
  task_description?: string;
  task_follow_handle?: string;
  task_tweet_id?: string;
  task_tweet_cashtag?: string;
  task_tweet_hashtag?: string;
  task_tweet_handle?: string;
  task_tweet_website?: string;
  task_join_tg?: string;
  task_join_tg_url?: string;
  task_count?: number;
  task_image_required?: boolean;
  task_xdm_target_handle?: string | string[];
  task_custom_config?: {
    task_title?: string;
    description?: string;
    required_fields?: PreviewRequiredField[];
  } | null;
  required_fields?: PreviewRequiredField[];
};

type CampaignUserPreviewModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaignTitle?: string;
  tasks: PreviewTask[];
  title?: string;
};

const normalizeHandle = (value: string | undefined) =>
  String(value || "").replace(/^@+/, "");

const getCountLabel = (taskCount?: number) => {
  const count = typeof taskCount === "number" && taskCount > 0 ? taskCount : 1;
  return count > 1 ? `${count} posts` : "1 post";
};

const getCustomTaskDescription = (task: PreviewTask) => {
  const fromConfig =
    typeof task.task_custom_config?.description === "string"
      ? task.task_custom_config.description.trim()
      : "";
  const fromLegacySubtitle =
    typeof task.task_subtitle === "string" ? task.task_subtitle.trim() : "";
  return fromConfig || fromLegacySubtitle;
};

const taskTypeRegistry: Record<TTask["task_type"], true> = {
  follow: true,
  tweet: true,
  retweet: true,
  reply: true,
  quote_tweet: true,
  reply_or_quote: true,
  join_telegram_group: true,
  x_dm: true,
  custom: true,
};

const isKnownTaskType = (taskType: string): taskType is TTask["task_type"] =>
  taskType in taskTypeRegistry;

const getTaskHeadline = (task: PreviewTask) => {
  const taskType = task.task_type;
  if (!taskType) return "Complete task";

  if (!isKnownTaskType(taskType)) {
    return `Complete ${taskType} task`;
  }

  switch (taskType) {
    case "follow":
      return `Follow @${normalizeHandle(task.task_follow_handle)}`;
    case "tweet": {
      if (task.task_tweet_hashtag) {
        return `Write ${getCountLabel(task.task_count)} with #${String(
          task.task_tweet_hashtag,
        ).replace(/^#/, "")}`;
      }
      if (task.task_tweet_cashtag) {
        return `Write ${getCountLabel(task.task_count)} with $${String(
          task.task_tweet_cashtag,
        ).replace(/^\$/, "")}`;
      }
      if (task.task_tweet_handle) {
        return `Write ${getCountLabel(task.task_count)} mentioning @${normalizeHandle(
          task.task_tweet_handle,
        )}`;
      }
      if (task.task_tweet_website) {
        return `Write ${getCountLabel(task.task_count)} sharing the URL below`;
      }
      if (task.task_image_required) {
        return `Write ${getCountLabel(task.task_count)} with an image`;
      }
      return `Write ${getCountLabel(task.task_count)}`;
    }
    case "retweet":
      return "Retweet the tweet";
    case "reply":
      return "Reply to the tweet";
    case "quote_tweet":
      return "Quote the tweet";
    case "reply_or_quote":
      return "Reply to or quote the tweet";
    case "join_telegram_group":
      return "Join the Telegram Group/Channel";
    case "x_dm": {
      const dmTarget = Array.isArray(task.task_xdm_target_handle)
        ? task.task_xdm_target_handle[0]
        : task.task_xdm_target_handle;
      return dmTarget
        ? `Send a DM to @${normalizeHandle(String(dmTarget))}`
        : "Send a DM";
    }
    case "custom":
      return "Complete Questionnaire";
    default:
      return exhaustive(taskType);
  }
};

const getTaskSubline = (task: PreviewTask) => {
  if (task.task_type === "custom") {
    return getCustomTaskDescription(task);
  }

  if (typeof task.task_description === "string" && task.task_description.trim()) {
    return task.task_description.trim();
  }

  if (
    task.task_type === "retweet" ||
    task.task_type === "reply" ||
    task.task_type === "quote_tweet" ||
    task.task_type === "reply_or_quote"
  ) {
    const tweetId = String(task.task_tweet_id || "").trim();
    return tweetId ? `https://x.com/i/status/${tweetId}` : "";
  }

  if (task.task_type === "join_telegram_group") {
    return String(task.task_join_tg_url || "").trim();
  }

  return "";
};

const normalizeTasks = (tasks: PreviewTask[]): PreviewTask[] =>
  tasks.map((task, index) => ({
    ...task,
    task_id: task.task_id || `preview-task-${index + 1}`,
  }));

/** Truncates text to 75 characters with a Read more / Read less toggle */
function TruncatedDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = React.useState(false);
  const isLong = text.length > 75;
  const displayed = isLong && !expanded ? text.slice(0, 75) : text;

  return (
    <span>
      {displayed}
      {isLong && !expanded && "... "}
      {isLong && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="ml-1 text-xs font-medium text-primary underline-offset-2 hover:underline focus:outline-none"
        >
          {expanded ? "Read less" : "Read more"}
        </button>
      )}
    </span>
  );
}

export function CampaignUserPreviewModal({
  open,
  onOpenChange,
  campaignTitle,
  tasks,
  title = "Preview As User",
}: CampaignUserPreviewModalProps) {
  const [selectedCustomTask, setSelectedCustomTask] = useState<PreviewTask | null>(
    null,
  );
  const normalizedPreviewTasks = useMemo(() => normalizeTasks(tasks), [tasks]);

  return (
    <>
      <CustomTaskSubmissionModal
        open={Boolean(selectedCustomTask)}
        task={
          selectedCustomTask
            ? (selectedCustomTask as unknown as QuestTask)
            : null
        }
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setSelectedCustomTask(null);
          }
        }}
        onCancel={() => setSelectedCustomTask(null)}
        onSubmit={async () => {
          setSelectedCustomTask(null);
        }}
      />

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-primary-bg border-neutral-border">
          <DialogTitle className="text-primary-text">{title}</DialogTitle>

          <div className="space-y-4">
            {campaignTitle && (
              <p className="text-sm text-secondary-text break-words">
                Campaign:{" "}
                <span className="text-primary-text font-medium">{campaignTitle}</span>
              </p>
            )}

            <div className="border-b border-neutral-border">
              <div className="flex items-end gap-6 text-sm">
                <span className="pb-2 border-b-2 border-red text-primary-text font-medium">
                  Tasks [0/{normalizedPreviewTasks.length}]
                </span>
                <span className="pb-2 text-tertiary-text">Results</span>
                <span className="pb-2 text-tertiary-text">Performance</span>
                <span className="pb-2 text-tertiary-text">Criteria</span>
              </div>
            </div>

            <div className="space-y-0">
              <div className="flex items-center gap-2 py-2">
                <Trophy className="w-5 h-5 text-primary-text" />
                <h3 className="text-2xl font-semibold text-primary-text">
                  Tasks to Complete ({normalizedPreviewTasks.length})
                </h3>
              </div>

              {normalizedPreviewTasks.length === 0 ? (
                <div className="py-6 text-sm text-tertiary-text">
                  No tasks configured yet.
                </div>
              ) : (
                normalizedPreviewTasks.map((task, index) => {
                  const subline = getTaskSubline(task);
                  const canOpenCustomTask =
                    task.task_type === "custom" &&
                    (Array.isArray(task.task_custom_config?.required_fields) ||
                      Array.isArray(task.required_fields));

                  return (
                    <div
                      key={task.task_id || `preview-row-${index}`}
                      className="bg-secondary-bg border-neutral-border border-b p-4"
                    >
                      <div className="p-0 flex items-start gap-2">
                        <div
                          className={`${index % 2 === 0
                            ? "bg-red text-inverse-text"
                            : "bg-secondary-bg text-red border border-red"
                            } p-1.5 rounded-lg`}
                        >
                          <XIcon width={12} height={12} />
                        </div>

                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="flex-1 text-sm text-primary-text">
                                {getTaskHeadline(task)}
                              </div>
                            </div>
                            <div className="flex items-center">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  if (canOpenCustomTask) {
                                    setSelectedCustomTask(task);
                                  }
                                }}
                                className="flex items-center gap-1.5"
                              >
                                Proceed
                                <ArrowUpRight className="w-4 h-4" />
                              </Button>
                              <span className="ml-2 inline-flex h-6 w-6 rounded-full border border-yellow" />
                            </div>
                          </div>

                          {subline && (
                            <div className="mt-2 text-xs text-secondary-text whitespace-pre-wrap break-words">
                              <TruncatedDescription text={subline} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
