import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sort_by = searchParams.get("sort_by") || "projects_mentioned_count_desc";
    const short_id = searchParams.get("short_id");
    const period = searchParams.get("period") || "pre_tge";
    const start = searchParams.get("start") || "0";
    const rawLimit = parseInt(searchParams.get("limit") || "20", 10);
    const limit = String(Math.min(rawLimit, 150));

    if (!short_id) {
      return NextResponse.json(
        { error: "short_id parameter is required" },
        { status: 400 }
      );
    }

    const apiUrl = `https://api.x-alpha.ai/tweet/project-watchlists-kol-counts?sort_by=${sort_by}&short_id=${short_id}&period=${period}&start=${start}&limit=${limit}`;

    const response = await fetch(apiUrl, {
      headers: {
        "accept": "application/json, text/plain, */*",
        "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
        "api-key": "ocT2HT99oa89RrtdSJgbg4ndFZwuRcap7DvVTveZ",
        "origin": "https://app.askroger.ai",
        "referer": "https://app.askroger.ai/",
        "source": "web app",
      },
    });

    if (!response.ok) {
      // Try to parse error message from response
      let errorMessage = `Upstream API error: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // If parsing fails, use default message
      }

      console.error(`Error fetching KOL accounts from upstream API:`, {
        status: response.status,
        statusText: response.statusText,
        url: apiUrl,
        period,
        short_id,
      });

      // Forward the actual status code from upstream
      return NextResponse.json(
        { 
          error: errorMessage,
          details: response.status === 404 ? "No data found for the specified period and watchlist" : undefined
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error fetching KOL accounts:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch KOL accounts" },
      { status: 500 }
    );
  }
}
