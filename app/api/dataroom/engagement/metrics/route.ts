import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    // Get the authorization header from the incoming request
    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      console.warn("engagement metrics API called without authorization header");
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    // Validate token format
    if (!authHeader.startsWith("Bearer ")) {
      console.warn("Invalid authorization header format");
      return NextResponse.json(
        { error: "Invalid authorization header format" },
        { status: 401 }
      );
    }

    // Optional handle for studio/brands/[handle] (view engagement for a brand)
    const handle = request.nextUrl.searchParams.get("handle");
    const url = new URL(`${EXTERNAL_API_BASE}/dataroom/engagement/metrics`);
    if (handle) url.searchParams.set("handle", handle);

    // Forward the request to the backend API with the auth header
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      if (response.status === 401) {
        console.warn("Backend API returned 401 - token may be invalid or expired");
        return NextResponse.json(
          { error: "Authentication failed - token may be invalid or expired" },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { error: errorData.error || errorData.detail || `Failed to fetch metrics: HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error fetching engagement metrics:", error);
    return NextResponse.json(
      { error: "Failed to fetch engagement metrics" },
      { status: 500 }
    );
  }
}
