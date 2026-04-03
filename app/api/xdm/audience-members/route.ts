import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  process.env.NEXT_PUBLIC_TRENDSAGE_API_URL ||
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";

const fetchOpts = (authHeader: string) => ({
  headers: {
    Authorization: authHeader,
    Accept: "application/json",
  },
  signal: AbortSignal.timeout(60000),
});

function parseHandle(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/^@+/, "").trim().toLowerCase();
}

function parseName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

function getCandidateRows(value: unknown): Record<string, unknown>[] {
  if (!value || typeof value !== "object") return [];
  const row = value as Record<string, unknown>;
  return [
    row,
    row.profile as Record<string, unknown>,
    row.member as Record<string, unknown>,
    row.item as Record<string, unknown>,
    row.data as Record<string, unknown>,
    row.attributes as Record<string, unknown>,
  ].filter((candidate): candidate is Record<string, unknown> => !!candidate);
}

function extractRecipient(value: unknown): { author_handle: string; twitter_name: string } | null {
  for (const candidate of getCandidateRows(value)) {
    const handle = parseHandle(
      candidate.author_handle ??
        candidate.handle ??
        candidate.x_handle ??
        candidate.twitter_handle ??
        candidate.username
    );

    if (!handle) continue;

    const name = parseName(
      candidate.twitter_name ??
        candidate.author_name ??
        candidate.display_name ??
        candidate.name ??
        candidate.full_name
    );

    return {
      author_handle: handle,
      twitter_name: name,
    };
  }

  return null;
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const { searchParams } = new URL(request.url);
    const shortId = searchParams.get("short_id");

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

    if (!shortId) {
      return NextResponse.json(
        { error: "short_id parameter is required" },
        { status: 400 }
      );
    }

    // 1. Get audience detail to determine type
    const getRes = await fetch(
      `${EXTERNAL_API_BASE}/audiences/get?short_id=${encodeURIComponent(shortId)}`,
      { method: "GET", ...fetchOpts(authHeader) }
    );
    if (!getRes.ok) {
      const err = await getRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.detail || err.error || `Audience not found: ${getRes.status}` },
        { status: getRes.status }
      );
    }
    const audienceData = await getRes.json();
    const audience = audienceData?.audience ?? audienceData;
    const type = audience?.type ?? "static";

    const recipients: Array<{ author_handle: string; twitter_name: string }> = [];
    const seen = new Set<string>();

      // 2b. Paginate through members (dynamic)
      let start = 0;
      const limit = 100;
      let hasMore = true;
      while (hasMore) {
        const membersRes = await fetch(
          `${EXTERNAL_API_BASE}/audiences/${encodeURIComponent(shortId)}/members?start=${start}&limit=${limit}&sort_by=quality_score_desc`,
          { method: "GET", ...fetchOpts(authHeader) }
        );
        if (!membersRes.ok) {
          const err = await membersRes.json().catch(() => ({}));
          return NextResponse.json(
            { error: err.detail || err.error || `Failed to fetch members: ${membersRes.status}` },
            { status: membersRes.status }
          );
        }
        const membersData = await membersRes.json();
        const profiles = membersData?.profiles ?? membersData?.items ?? [];
        for (const profile of profiles) {
          const recipient = extractRecipient(profile);
          if (!recipient) continue;
          if (seen.has(recipient.author_handle)) continue;
          seen.add(recipient.author_handle);
          recipients.push(recipient);
        }
        hasMore = profiles.length >= limit;
        start += limit;
        if (start > 20000) break;
      }

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "Audience has no members" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        recipients: recipients.map((r) => ({
          ...r,
          handle: r.author_handle,
        })),
        total_recipients: recipients.length,
      },
    });
  } catch (error: unknown) {
    console.error("Error fetching audience members:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch audience members" },
      { status: 500 }
    );
  }
}
