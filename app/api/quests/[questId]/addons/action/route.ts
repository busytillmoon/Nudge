import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

function normalizeXdmAddonPayload(body: any) {
  if (!body || body.action_config?.action_kind !== "x_dm") {
    return body;
  }

  const targetHandles = Array.isArray(body.action_targets)
    ? body.action_targets
        .map((target: any) =>
          typeof target?.target_key === "string" ? target.target_key.trim() : ""
        )
        .filter((target: string) => target.length > 0)
    : [];

  const primaryTarget =
    targetHandles[0] ||
    (typeof body.task_xdm_target_handle === "string"
      ? body.task_xdm_target_handle.trim()
      : "");

  const instructions =
    typeof body?.action_config?.config_json?.instructions === "string"
      ? body.action_config.config_json.instructions.trim()
      : "";
  const defaultMessage =
    typeof body?.action_config?.config_json?.default_message === "string"
      ? body.action_config.config_json.default_message.trim()
      : "";
  const guidelines = instructions || defaultMessage || "DM outreach task";

  return {
    ...body,
    // Backward-compatible field for older backend validators.
    ...(primaryTarget || body.task_xdm_target_handle
      ? {
          task_xdm_target_handle:
            primaryTarget || body.task_xdm_target_handle,
        }
      : {}),
    // Backward-compatible task payload for older backend add-on handlers.
    tasks:
      Array.isArray(body.tasks) && body.tasks.length > 0
        ? body.tasks
        : [
            {
              task_type: "x_dm",
              ...(primaryTarget
                ? { task_xdm_target_handle: primaryTarget }
                : {}),
              task_xdm_guidelines: guidelines,
              task_xdm_verification_mode: "platform_only",
              task_description: guidelines,
            },
          ],
  };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ questId: string }> }
) {
  try {
    const { questId } = await params;
    const rawBody = await request.json();
    const isNullParentQuestId = questId.trim().toLowerCase() === "null";
    const body = normalizeXdmAddonPayload({
      ...rawBody,
      ...(isNullParentQuestId ? { parent_id: null } : {}),
    });
    const authHeader =
      request.headers.get("authorization") ??
      request.headers.get("Authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    headers.Authorization = authHeader;

    const response = await fetch(
      isNullParentQuestId
        ? `${EXTERNAL_API_BASE}/quests/addons/action`
        : `${EXTERNAL_API_BASE}/quests/${questId}/addons/action`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      }
    );
    
    if (!response.ok) {
      let errorMessage = "Failed to create add-on action";
      try {
        const errorData = await response.json();
        errorMessage =
          errorData?.detail || errorData?.message || errorData?.error || errorMessage;
      } catch {
        const rawError = await response.text();
        if (rawError) {
          errorMessage = rawError;
        }
      }

      return NextResponse.json({ error: errorMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to create add-on action:", error);
    return NextResponse.json(
      { error: "Failed to create add-on action" },
      { status: 500 }
    );
  }
}
