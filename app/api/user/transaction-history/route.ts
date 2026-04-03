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

    const searchParams = request.nextUrl.searchParams;
    const sortBy = searchParams.get("sort_by") || "created_at_desc";
    const start = searchParams.get("start") || "0";
    const limit = searchParams.get("limit") || "10";

    const response = await fetch(
      `${EXTERNAL_API_BASE}/user/transaction-history?sort_by=${sortBy}&start=${start}&limit=${limit}`,
      {
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(30000),
      }
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    console.error("Error fetching transaction history:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch transaction history" },
      { status: 500 }
    );
  }
}


