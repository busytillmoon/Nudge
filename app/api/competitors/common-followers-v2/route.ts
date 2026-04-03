import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) {
    return NextResponse.json(
      { error: "Authorization header is required" },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const params = new URLSearchParams(searchParams.toString());
    const short_id = params.get("short_id");

    if (!short_id) {
      return NextResponse.json(
        { error: "short_id parameter is required" },
        { status: 400 }
      );
    }

    if (!params.get("sort_by")) {
      params.set("sort_by", "watchlist_authors_followed_count_desc");
    }
    if (!params.get("start")) {
      params.set("start", "0");
    }
    if (!params.get("limit")) {
      params.set("limit", "20");
    }

    const apiUrl = `${EXTERNAL_API_BASE}/common-followers/summary-v2?${params.toString()}`;

    const response = await fetch(apiUrl, {
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      let errorMessage = `Upstream API error: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorData.message || errorData.error || errorMessage;
      } catch {
        // ignore parse failures
      }

      console.error("Error fetching common followers v2 from Dopamyn API:", {
        status: response.status,
        short_id,
      });

      return NextResponse.json(
        {
          error: errorMessage,
          details:
            response.status === 404
              ? "No data found for the specified watchlist"
              : response.status === 503
              ? "Tinybird not configured on server"
              : undefined,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error fetching common followers v2:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch common followers",
      },
      { status: 500 }
    );
  }
}
