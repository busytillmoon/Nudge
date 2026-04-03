import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    // Get the authorization header from the incoming request
    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    // Forward the request to the backend API summary endpoint
    const response = await fetch(
      `${EXTERNAL_API_BASE}/user/earnings/summary`,
      {
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(30000), // 30 second timeout
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json(
          { error: "Authentication failed - token may be invalid or expired" },
          { status: 401 }
        );
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error fetching earnings summary:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch earnings summary" },
      { status: error.response?.status || 500 }
    );
  }
}

