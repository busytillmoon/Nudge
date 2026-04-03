import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE = process.env.NEXT_PUBLIC_CREDBUZZ_API_URL;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const url = `${EXTERNAL_API_BASE}/quests/tasks/${taskId}/metrics/account-timeline`;

    // Get Authorization header from the request
    const authHeader = request.headers.get("authorization");

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch account timeline:", error);
    return NextResponse.json(
      { error: "Failed to fetch account timeline" },
      { status: 500 }
    );
  }
}
