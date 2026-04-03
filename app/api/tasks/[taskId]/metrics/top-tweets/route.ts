import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE = process.env.NEXT_PUBLIC_CREDBUZZ_API_URL;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const url = `${EXTERNAL_API_BASE}/quests/tasks/${taskId}/metrics/top-tweets`;

    // Get Authorization header from the request
    const authHeader = request.headers.get("authorization");

    // Get query parameters for pagination and filters
    const searchParams = request.nextUrl.searchParams;
    const offset = searchParams.get("offset");
    const limit = searchParams.get("limit");
    const sort = searchParams.get("sort");
    const viewsGte = searchParams.get("views_gte");
    const viewsLte = searchParams.get("views_lte");
    const likesGte = searchParams.get("likes_gte");
    const likesLte = searchParams.get("likes_lte");

    // Build query string
    const queryParams = new URLSearchParams();
    if (offset) queryParams.append("offset", offset);
    if (limit) queryParams.append("limit", limit);
    if (sort) queryParams.append("sort", sort);
    if (viewsGte) queryParams.append("views_gte", viewsGte);
    if (viewsLte) queryParams.append("views_lte", viewsLte);
    if (likesGte) queryParams.append("likes_gte", likesGte);
    if (likesLte) queryParams.append("likes_lte", likesLte);

    const finalUrl = queryParams.toString()
      ? `${url}?${queryParams.toString()}`
      : url;

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const response = await fetch(finalUrl, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch top tweets:", error);
    return NextResponse.json(
      { error: "Failed to fetch top tweets" },
      { status: 500 }
    );
  }
}

