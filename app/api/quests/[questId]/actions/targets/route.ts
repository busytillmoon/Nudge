import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ questId: string }> }
) {
  try {
    const { questId } = await params;
    const authHeader =
      request.headers.get("authorization") ??
      request.headers.get("Authorization");

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers.Authorization = authHeader;
    }

    const response = await fetch(
      `${EXTERNAL_API_BASE}/quests/${questId}/actions/targets`,
      {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(30000),
      }
    );

    if (!response.ok) {
      let errorMessage = "Failed to fetch addon targets";

      try {
        const errorData = await response.json();
        errorMessage =
          errorData?.detail || errorData?.message || errorData?.error || errorMessage;
      } catch {
        const rawError = await response.text();
        if (rawError) errorMessage = rawError;
      }

      return NextResponse.json({ error: errorMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch addon targets:", error);
    return NextResponse.json(
      { error: "Failed to fetch addon targets" },
      { status: 500 }
    );
  }
}
