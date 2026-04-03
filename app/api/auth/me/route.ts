import { NextRequest, NextResponse } from "next/server";
import { normalizeProfileImageUrlsDeep } from "@/lib/profile-image";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const response = await fetch(`${EXTERNAL_API_BASE}/auth/me`, {
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(45000),
    });

    // Pass through 202 status for webhook sync not yet complete
    if (response.status === 202) {
      return NextResponse.json(
        { message: "Account syncing" },
        { status: 202 }
      );
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || errorData.message || `HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    normalizeProfileImageUrlsDeep(data);
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error fetching auth/me:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
