import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

export async function POST(request: NextRequest) {
  try {
    // Get the authorization header from the incoming request
    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      console.warn("delete-competitors API called without authorization header");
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

    const token = authHeader.replace("Bearer ", "").trim();
    if (!token) {
      console.warn("Empty token provided");
      return NextResponse.json(
        { error: "Empty token provided" },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { competitors } = body;

    if (!competitors || !Array.isArray(competitors) || competitors.length === 0) {
      return NextResponse.json(
        { error: "Competitors list cannot be empty" },
        { status: 400 }
      );
    }

    // Forward the request to the backend API with the auth header
    const response = await fetch(`${EXTERNAL_API_BASE}/user/competitors/delete`, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ competitors }),
      signal: AbortSignal.timeout(30000), // 30 second timeout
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

      if (response.status === 400) {
        return NextResponse.json(
          { error: errorData.detail || "Invalid request" },
          { status: 400 }
        );
      }

      if (response.status === 404) {
        return NextResponse.json(
          { error: errorData.detail || "No watchlist found for user" },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { error: errorData.detail || `Failed to delete competitors: HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error deleting competitors:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete competitors from watchlist" },
      { status: error.response?.status || 500 }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
