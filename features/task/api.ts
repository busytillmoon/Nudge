import {
  TaskMetrics,
  TopTweetsResponse,
} from "@/app/studio/campaigns/[questId]/-components/tabs/CampaignPerformanceTab";
import { TTask } from "./domain";
import { requestDto } from "./dto";
import { createQS } from "@/lib/utils";
import { getClerkToken } from "@/lib/auth/clerk-token";

async function fetcher(url: string, options?: RequestInit | undefined) {
  const token = await getClerkToken();

  const headers = new Headers(options?.headers);

  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
  });
}

export async function addTaskMutation({
  tasks,
  shareableId,
}: {
  shareableId: string;
  tasks: TTask[];
}) {
  // Prepare tasks for API (remove user-specific fields and empty values)
  const tasksForApi = tasks.map((task) => requestDto(task));

  const response = await fetcher(`/api/quests/${shareableId}`, {
    method: "PATCH",
    body: JSON.stringify({
      tasks: tasksForApi,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to update tasks");
  }
}

/**
 *
 * @throws nothing, return { ..., account_metrics: undefined } as value
 */
export async function accountMetricQuery(task: TTask): Promise<TaskMetrics> {
  try {
    const response = await fetcher(
      `/api/tasks/${task.task_id}/metrics/account-timeline`,
    );

    // TODO: Ask Buddha
    if (!response.ok) {
      // Handle 404 gracefully - metrics might not be available yet
      if (response.status === 404) {
        console.warn(`Metrics not available for task ${task.task_id} (404)`);
        return {
          task_id: task.task_id,
          task_type: task.task_type,
          account_handle:
            "task_follow_handle" in task ? task.task_follow_handle : undefined,
          account_metrics: undefined,
        };
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return {
      task_id: task.task_id,
      task_type: task.task_type,
      account_handle:
        "task_follow_handle" in task ? task.task_follow_handle : undefined,
      account_metrics: data.data || undefined,
    };
  } catch (err) {
    console.error(`Error fetching metrics for task ${task.task_id}:`, err);
    return {
      task_id: task.task_id,
      task_type: task.task_type,
      account_handle:
        "task_follow_handle" in task ? task.task_follow_handle : undefined,
      account_metrics: undefined,
    };
  }
}

/**
 *
 * @throws nothing, return { ..., tweet_metrics: null } as value
 */
export async function tweetMetricQuery(task: TTask) {
  try {
    const response = await fetcher(
      `/api/tasks/${task.task_id}/metrics/tweet-timeline`,
    );

    if (!response.ok) {
      // Handle 404 gracefully - metrics might not be available yet
      if (response.status === 404) {
        console.warn(
          `Tweet metrics not available for task ${task.task_id} (404)`,
        );
        return {
          task_id: task.task_id,
          task_type: task.task_type,
          tweet_id: task.task_tweet_id,
          tweet_metrics: null,
        };
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return {
      task_id: task.task_id,
      task_type: task.task_type,
      tweet_id: task.task_tweet_id,
      tweet_metrics: data.data || null,
    };
  } catch (err) {
    console.error(
      `Error fetching tweet metrics for task ${task.task_id}:`,
      err,
    );
    return {
      task_id: task.task_id,
      task_type: task.task_type,
      tweet_id: task.task_tweet_id,
      tweet_metrics: null,
    };
  }
}

/**
 *
 * @throws nothing, return null as value
 */
export async function topTweetsQuery(taskTweetId: string) {
  try {
    // Build query parameters - only limit to 5
    const qs = createQS({
      offset: 0,
      limit: 5,
      sort: "likes_desc",
    });

    const response = await fetcher(
      `/api/tasks/${taskTweetId}/metrics/top-tweets?${qs}`,
    );

    if (response.status === 404) {
      console.warn(`Top tweets not available for task ${taskTweetId} (404)`);
      return null;
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: { data?: TopTweetsResponse } = await response.json();
    return data.data ?? null;
  } catch (err) {
    console.error("Error fetching top tweets:", err);
    return null;
  }
}
