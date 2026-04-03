import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    // Get the authorization header from the incoming request
    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      console.warn("get-competitor-suggestions API called without authorization header");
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

    // Forward the request to the backend API with the auth header
    const response = await fetch(`${EXTERNAL_API_BASE}/user/competitors/suggestions`, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(30000), // 30 second timeout
    });


    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.log("Competitor Suggestions API Error:", errorData);
      if (response.status === 401) {
        console.warn("Backend API returned 401 - token may be invalid or expired");
        return NextResponse.json(
          { error: "Authentication failed - token may be invalid or expired" },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { error: errorData.detail || `Error getting potential competitors: HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error fetching competitor suggestions:", error);
    return NextResponse.json(
      { error: error.message || "Error getting potential competitors" },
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
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
