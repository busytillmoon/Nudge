import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const actionKind = searchParams.get("action_kind") || "x_dm";

    const upstreamParams = new URLSearchParams();
    upstreamParams.set("action_kind", actionKind);

    const response = await fetch(
      `${EXTERNAL_API_BASE}/quests/actions/my-earnings?${upstreamParams.toString()}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(30000),
      }
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch DM earnings";
    console.error("Failed to fetch DM earnings:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
