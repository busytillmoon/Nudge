import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE = process.env.NEXT_PUBLIC_CREDBUZZ_API_URL;

function normalizeCustomTaskTitle(task: any) {
  const customConfig =
    task?.task_custom_config && typeof task.task_custom_config === "object"
      ? task.task_custom_config
      : {};
  const titleFromConfig =
    typeof customConfig.task_title === "string"
      ? customConfig.task_title.trim()
      : "";
  const titleFromTask =
    typeof task?.task_title === "string" ? task.task_title.trim() : "";
  const normalizedTitle = titleFromConfig || titleFromTask;

  if (!normalizedTitle) return task;

  return {
    ...task,
    task_title: normalizedTitle,
    task_custom_config: {
      ...customConfig,
      task_title: normalizedTitle,
    },
  };
}

function normalizeQuestDetailsResponse(payload: any) {
  if (!payload || typeof payload !== "object") return payload;

  const details =
    payload?.data && typeof payload.data === "object" ? payload.data : payload;
  if (!Array.isArray(details.tasks)) return payload;

  const normalizedDetails = {
    ...details,
    tasks: details.tasks.map((task: any) =>
      task?.task_type === "custom" ? normalizeCustomTaskTitle(task) : task
    ),
  };

  if (payload?.data && typeof payload.data === "object") {
    return {
      ...payload,
      data: normalizedDetails,
    };
  }

  return normalizedDetails;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ questId: string }> }
) {
  try {
    const { questId } = await params;
    const url = `${EXTERNAL_API_BASE}/quests/${questId}/details`;

    // Get Authorization header from the request
    const authHeader = request.headers.get("authorization");

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(normalizeQuestDetailsResponse(data));
  } catch (error) {
    console.error("Failed to fetch quest details:", error);
    return NextResponse.json(
      { error: "Failed to fetch quest details" },
      { status: 500 }
    );
  }
}
