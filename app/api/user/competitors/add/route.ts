import { NextRequest, NextResponse } from "next/server";
import { normalizeXHandle } from "@/lib/x-handle";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

export async function POST(request: NextRequest) {
  try {
    // Get the authorization header from the incoming request
    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      console.warn("add-competitors API called without authorization header");
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    // Validate token format
    if (!authHeader.startsWith("Bearer ")) {
      console.warn("Invalid authorization header format");
      return NextResponse.json(
        { error: "Invalid authorization header format" },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "").trim();
    if (!token) {
      console.warn("Empty token provided");
      return NextResponse.json(
        { error: "Empty token provided" },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { competitors, short_id } = body as {
      competitors?: string[];
      short_id?: string;
    };

    if (!competitors || !Array.isArray(competitors) || competitors.length === 0) {
      return NextResponse.json(
        { error: "Competitors list cannot be empty" },
        { status: 400 }
      );
    }

    const cleanedCompetitors = competitors
      .map((handle) => normalizeXHandle(String(handle || "")))
      .filter(Boolean);

    if (cleanedCompetitors.length === 0) {
      return NextResponse.json(
        { error: "Competitors list cannot be empty" },
        { status: 400 }
      );
    }

    const upstreamHeaders = {
      Authorization: authHeader,
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    const parseResponseMessage = async (response: Response) => {
      const text = await response
        .clone()
        .text()
        .catch(() => "");
      if (!text) return "";
      try {
        const parsed = JSON.parse(text) as {
          detail?: string;
          error?: string;
          message?: string;
        };
        return String(parsed.detail || parsed.error || parsed.message || text);
      } catch {
        return text;
      }
    };

    const isWatchlistAccessError = (_status: number, message: string) =>
      /(watchlist.*not found|watchlist not found|permission|not owned|ownership|no watchlist found|forbidden)/i.test(
        message.toLowerCase()
      );

    const addToSpecificWatchlist = (targetShortId: string) =>
      fetch(`${EXTERNAL_API_BASE}/watchlists/update-items`, {
        method: "PUT",
        headers: upstreamHeaders,
        body: JSON.stringify({
          short_id: targetShortId,
          update_type: "add",
          type: "account",
          items: cleanedCompetitors.map((author_handle) => ({ author_handle })),
        }),
        signal: AbortSignal.timeout(30000),
      });

    const addToSpecificUserWatchlist = (targetShortId: string) =>
      fetch(`${EXTERNAL_API_BASE}/user/watchlists/update-items`, {
        method: "PUT",
        headers: upstreamHeaders,
        body: JSON.stringify({
          short_id: targetShortId,
          items: cleanedCompetitors.map((author_handle) => ({ author_handle })),
        }),
        signal: AbortSignal.timeout(30000),
      });

    const addToUserCompetitors = () =>
      fetch(`${EXTERNAL_API_BASE}/user/competitors/add`, {
        method: "POST",
        headers: upstreamHeaders,
        body: JSON.stringify({ competitors: cleanedCompetitors }),
        signal: AbortSignal.timeout(30000),
      });

    const resolveCurrentShortId = async (): Promise<string | null> => {
      const competitorsResponse = await fetch(`${EXTERNAL_API_BASE}/user/competitors`, {
        method: "GET",
        headers: upstreamHeaders,
        signal: AbortSignal.timeout(30000),
      });
      if (!competitorsResponse.ok) return null;

      const competitorsData = await competitorsResponse
        .json()
        .catch(() => ({} as { short_id?: string | null }));
      const resolvedShortId = competitorsData?.short_id;
      if (typeof resolvedShortId !== "string") return null;
      const trimmed = resolvedShortId.trim();
      return trimmed.length > 0 ? trimmed : null;
    };

    const providedShortId =
      typeof short_id === "string" && short_id.trim().length > 0
        ? short_id.trim()
        : null;

    const shouldRetryForWatchlistError = async (candidate: Response) => {
      if (candidate.ok) return false;
      const message = await parseResponseMessage(candidate);
      return isWatchlistAccessError(candidate.status, message);
    };

    // Always use backend-managed competitors endpoint first so self handle
    // gets auto-included in the watchlist.
    let response = await addToUserCompetitors();

    // Fallback: if backend returns a watchlist-access error, try explicit short_id flows.
    if (await shouldRetryForWatchlistError(response)) {
      const resolvedShortId = providedShortId || (await resolveCurrentShortId());
      if (resolvedShortId) {
        response = await addToSpecificUserWatchlist(resolvedShortId);
        if (await shouldRetryForWatchlistError(response)) {
          response = await addToSpecificWatchlist(resolvedShortId);
        }
      }
    }

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({} as { detail?: string; error?: string; message?: string }));

      if (response.status === 401) {
        console.warn("Backend API returned 401 - token may be invalid or expired");
        return NextResponse.json(
          { error: "Authentication failed - token may be invalid or expired" },
          { status: 401 }
        );
      }

      if (response.status === 400) {
        return NextResponse.json(
          { error: errorData.detail || errorData.error || errorData.message || "Invalid request" },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          error:
            errorData.detail ||
            errorData.error ||
            errorData.message ||
            `Failed to add competitors: HTTP ${response.status}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(
      data?.success === undefined
        ? {
            success: true,
            message: data?.message || "Competitors updated",
            competitors: cleanedCompetitors,
            ...data,
          }
        : data
    );
  } catch (error: unknown) {
    const err = error as { message?: string; response?: { status?: number } };
    console.error("Error adding competitors:", error);
    return NextResponse.json(
      { error: err.message || "Failed to add competitors to watchlist" },
      { status: err.response?.status || 500 }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
