import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  try {
    const response = await fetch(`${EXTERNAL_API_BASE}/jobs/${jobId}/retry`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (response.ok) {
      const result = await response.json();
      // The API returns { result: {...}, message: "..." }
      return NextResponse.json({
        data: result.result || result.data,
        message: result.message,
      });
    } else {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP ${response.status}`);
    }
  } catch (error) {
    console.error(`Failed to retry job ${jobId}:`, error);
    return NextResponse.json(
      {
        error: "Failed to retry job",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
