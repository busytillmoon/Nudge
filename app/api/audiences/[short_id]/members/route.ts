import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ short_id: string }> }
) {
  try {
    const { short_id } = await params;
    const authHeader = request.headers.get("authorization");
    const { searchParams } = new URL(request.url);
    const start = searchParams.get("start") || "0";
    const limit = searchParams.get("limit") || "30";
    const sortBy = searchParams.get("sort_by") || "quality_score_desc";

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
      `${EXTERNAL_API_BASE}/audiences/${short_id}/members?start=${start}&limit=${limit}&sort_by=${sortBy}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(30000),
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
  } catch (error: any) {
    console.error("Error getting audience members:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get audience members" },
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
