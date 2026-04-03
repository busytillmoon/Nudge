import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await params;
    const body = await request.json();

    const url = `${EXTERNAL_API_BASE}/quests/verification/task/${encodeURIComponent(taskId)}/verify`;
    const authHeader = request.headers.get("authorization");

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    if (authHeader) headers.Authorization = authHeader;

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(40000),
    });

    const responseText = await response.text();
    const data =
      responseText.trim().length > 0
        ? JSON.parse(responseText)
        : { success: response.ok };

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Task verification proxy error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to verify task" },
      { status: 500 },
    );
  }
}

