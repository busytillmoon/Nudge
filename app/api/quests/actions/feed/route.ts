import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const actionKind = searchParams.get("action_kind");
    const limit = searchParams.get("limit");
    const offset = searchParams.get("offset");
    const previewTargetsLimit = searchParams.get("preview_targets_limit");
    const includeClosed = searchParams.get("include_closed");

    const upstreamParams = new URLSearchParams();
    if (actionKind) upstreamParams.set("action_kind", actionKind);
    if (limit) upstreamParams.set("limit", limit);
    if (offset) upstreamParams.set("offset", offset);
    if (previewTargetsLimit) {
      upstreamParams.set("preview_targets_limit", previewTargetsLimit);
    }
    if (includeClosed) upstreamParams.set("include_closed", includeClosed);

    const queryString = upstreamParams.toString();
    const url = `${EXTERNAL_API_BASE}/quests/actions/feed${
      queryString ? `?${queryString}` : ""
    }`;

    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(30000),
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch action campaign feed";
    console.error("Failed to fetch action campaign feed:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
