import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await context.params;
    if (!handle) {
      return NextResponse.json(
        { error: "Creator handle required" },
        { status: 400 }
      );
    }

    const url = `${EXTERNAL_API_BASE}/studio/creators/${encodeURIComponent(handle)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30000),
    });

    if (response.status === 404) {
      return NextResponse.json(
        { error: "Creator not found" },
        { status: 404 }
      );
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Failed to fetch studio creator:", error);
    return NextResponse.json(
      { error: "Failed to fetch creator" },
      { status: 500 }
    );
  }
}
