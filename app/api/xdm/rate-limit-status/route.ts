import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  process.env.NEXT_PUBLIC_TRENDSAGE_API_URL ||
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");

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

    const { searchParams } = new URL(request.url);
    const senderXId = searchParams.get("sender_x_id");
    const qs = senderXId ? `?sender_x_id=${senderXId}` : "";

    const response = await fetch(`${EXTERNAL_API_BASE}/xdm/rate-limit-status${qs}`, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || errorData.error || errorData.message || `HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const text = await response.text();
    const safeText = text.replace(/"(sender_x_id)"\s*:\s*(\d{16,})/g, '"$1": "$2"');
    return new NextResponse(safeText, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error fetching XDM rate limit status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch rate limit status" },
      { status: 500 }
    );
  }
}
