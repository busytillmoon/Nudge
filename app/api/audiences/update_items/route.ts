import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";

export async function PUT(request: NextRequest) {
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

    const body = await request.json();

    // Sanitize request body to only include expected fields
    const sanitizedBody: any = {
      short_id: body.short_id,
      update_type: body.update_type,
      items: [],
    };

    // Ensure each item has author_id and only includes expected fields
    if (body.items && Array.isArray(body.items)) {
      sanitizedBody.items = body.items.map((item: any) => ({
        author_id: item.author_id,
        author_handle: item.author_handle,
      }));
    }

    const response = await fetch(`${EXTERNAL_API_BASE}/audiences/update_items`, {
      method: "PUT",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sanitizedBody),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      // Handle Pydantic validation errors
      const errorMessage =
        errorData.detail ||
        errorData.error ||
        (typeof errorData === 'string' ? errorData : null) ||
        `HTTP ${response.status}`;
      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Transform response to handle null datetime values
    if (data.audience) {
      const now = new Date().toISOString();
      if (!data.audience.created_at || data.audience.created_at === null) {
        data.audience.created_at = now;
      }
      if (!data.audience.updated_at || data.audience.updated_at === null) {
        data.audience.updated_at = now;
      }
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error updating audience items:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update audience items" },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
