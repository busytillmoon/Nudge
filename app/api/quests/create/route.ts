import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

function normalizeXdmCreatePayload(body: Record<string, unknown>): Record<string, unknown> {
  if (body.action_config == null || (body.action_config as Record<string, unknown>).action_kind !== "x_dm") {
    return body;
  }

  const targets = Array.isArray(body.action_targets) ? body.action_targets : [];
  const primaryTarget: string =
    targets
      .map((t: unknown) => (typeof (t as Record<string, unknown>)?.target_key === "string" ? ((t as Record<string, unknown>).target_key as string).trim() : ""))
      .find((h: string) => h.length > 0) ??
    (typeof body.creator_x_handle === "string" ? body.creator_x_handle.replace(/^@+/, "").trim() : "");

  const actionConfig = body.action_config as Record<string, unknown>;
  const configJson = (actionConfig.config_json ?? {}) as Record<string, unknown>;
  const guidelines =
    (typeof configJson.instructions === "string" ? configJson.instructions.trim() : "") ||
    (typeof configJson.default_message === "string" ? configJson.default_message.trim() : "") ||
    "DM outreach task";

  return {
    ...body,
    ...(primaryTarget ? { task_xdm_target_handle: primaryTarget } : {}),
    tasks: Array.isArray(body.tasks) && (body.tasks as unknown[]).length > 0
      ? body.tasks
      : [
          {
            task_type: "x_dm",
            ...(primaryTarget ? { task_xdm_target_handle: primaryTarget } : {}),
            task_xdm_guidelines: guidelines,
            task_xdm_verification_mode: "platform_only",
            task_description: guidelines,
          },
        ],
  };
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const rawBody = await request.json();
    const body = normalizeXdmCreatePayload(rawBody);

    const idempotencyKey = request.headers.get("x-idempotency-key");
    const forwardHeaders: Record<string, string> = {
      Authorization: authHeader,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (idempotencyKey) {
      forwardHeaders["x-idempotency-key"] = idempotencyKey;
    }

    const response = await fetch(`${EXTERNAL_API_BASE}/quests/create`, {
      method: "POST",
      headers: forwardHeaders,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || errorData.message || "Failed to create quest" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error creating quest:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create quest",
      },
      { status: 500 }
    );
  }
}
