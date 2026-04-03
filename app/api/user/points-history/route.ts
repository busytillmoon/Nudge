import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const params = new URLSearchParams();
    if (searchParams.get("start")) params.set("start", searchParams.get("start")!);
    if (searchParams.get("limit")) params.set("limit", searchParams.get("limit")!);

    const response = await fetch(
      `${EXTERNAL_API_BASE}/user/points-history?${params.toString()}`,
      {
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(30000),
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json(
          { error: "Authentication failed" },
          { status: 401 }
        );
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error fetching points history:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch points history" },
      { status: 500 }
    );
  }
}
