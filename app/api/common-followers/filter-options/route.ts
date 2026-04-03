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
    const qs = searchParams.toString();
    const apiUrl = `${EXTERNAL_API_BASE}/common-followers/filter-options${qs ? `?${qs}` : ""}`;

    const response = await fetch(apiUrl, {
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      let errorMessage = `Upstream API error: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage =
          errorData.detail || errorData.message || errorData.error || errorMessage;
      } catch {
        /* use default */
      }
      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error fetching common followers filter options:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch filter options",
      },
      { status: 500 }
    );
  }
}
