import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) {
    return NextResponse.json(
      { error: "Authorization header is required" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { author_handle, sort_by = "followers_count_desc", start = 0, limit = 30 } = body;

    if (!author_handle || !Array.isArray(author_handle) || author_handle.length === 0) {
      return NextResponse.json(
        { error: "author_handle array is required" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${EXTERNAL_API_BASE}/user/author-handle-details?start=${start}&limit=${limit}`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          author_handle,
          sort_by,
        }),
      }
    );

    if (!response.ok) {
      console.error(`Author details API responded with status ${response.status}`);
      const errorText = await response.text();
      console.error("Error response:", errorText);
      return NextResponse.json(
        { error: `API request failed with status ${response.status}`, details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching author details:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch author details",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

