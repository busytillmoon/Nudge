import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

/**
 * GET /api/locations
 * Fetches available locations from the backend master API
 * This endpoint is heavily cached on the backend
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const search = searchParams.get("search") || "";

    // Build query params
    const params = new URLSearchParams();
    if (search) {
      params.append("search", search);
    }

    const queryString = params.toString();
    const url = `${EXTERNAL_API_BASE}/master/locations${
      queryString ? `?${queryString}` : ""
    }`;

    // Fetch from backend with aggressive caching
    // The backend should handle caching, but we can also cache on Next.js side
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      // Use Next.js cache for 1 hour (3600 seconds)
      next: { revalidate: 10 },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Backend error response:", errorText);
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    // Normalize response structure - backend may return { success, data: { locations }, message }
    // or { locations } directly
    let normalizedData = data;

    if (data?.data?.locations) {
      // Backend returns { success, data: { locations }, message }
      normalizedData = {
        success: data.success,
        data: {
          locations: data.data.locations,
        },
        message: data.message,
      };
    } else if (data?.locations) {
      // Backend returns { locations }
      normalizedData = {
        locations: data.locations,
      };
    }

    // Return with cache headers
    return NextResponse.json(normalizedData, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("Failed to fetch locations:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch locations",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
