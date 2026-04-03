import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";
const DEFAULT_MEMBERS_LITE_PROXY_TIMEOUT_MS = 180000;

function parseMembersLiteTimeoutMs(value: string | undefined): number {
  if (!value) return DEFAULT_MEMBERS_LITE_PROXY_TIMEOUT_MS;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1000) {
    return DEFAULT_MEMBERS_LITE_PROXY_TIMEOUT_MS;
  }
  return parsed;
}

const MEMBERS_LITE_PROXY_TIMEOUT_MS = parseMembersLiteTimeoutMs(
  process.env.AUDIENCE_MEMBERS_LITE_PROXY_TIMEOUT_MS
);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ short_id: string }> }
) {
  try {
    const { short_id } = await params;
    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    if (!authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Invalid authorization header format" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${EXTERNAL_API_BASE}/audiences/${short_id}/members-lite`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(MEMBERS_LITE_PROXY_TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || errorData.error || `HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error getting audience members lite:", error);
    const isTimeoutError =
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError" ||
        /timeout|aborted/i.test(error.message));

    if (isTimeoutError) {
      return NextResponse.json(
        {
          error:
            "Audience members request timed out. Please retry in a moment.",
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to get audience members lite",
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
