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

function extractHandlesFromItems(items: Array<{ author_handle?: string }>): string[] {
  const handles: string[] = [];
  const seen = new Set<string>();
  for (const item of items ?? []) {
    const h = (item.author_handle || "").replace(/^@+/, "").trim().toLowerCase();
    if (h && !seen.has(h)) {
      seen.add(h);
      handles.push(h);
    }
  }
  return handles;
}

function extractHandlesFromProfiles(profiles: Array<{ author_handle?: string }>): string[] {
  const handles: string[] = [];
  const seen = new Set<string>();
  for (const p of profiles ?? []) {
    const h = (p.author_handle || "").replace(/^@+/, "").trim().toLowerCase();
    if (h && !seen.has(h)) {
      seen.add(h);
      handles.push(h);
    }
  }
  return handles;
}

export async function POST(request: NextRequest) {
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
    const { audience_short_id, message, sender_x_id } = body;

    if (!audience_short_id || !message) {
      return NextResponse.json(
        { error: "audience_short_id and message are required" },
        { status: 400 }
      );
    }

    // 1. Get audience detail to determine type
    const getRes = await fetch(
      `${EXTERNAL_API_BASE}/audiences/get?short_id=${encodeURIComponent(audience_short_id)}`,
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

    let handles: string[] = [];

    if (type === "static") {
      // 2a. Paginate through items
      let page = 1;
      const limit = 100;
      let hasMore = true;
      while (hasMore) {
        const itemsRes = await fetch(
          `${EXTERNAL_API_BASE}/audiences/${encodeURIComponent(audience_short_id)}/items?page=${page}&limit=${limit}`,
          { method: "GET", ...fetchOpts(authHeader) }
        );
        if (!itemsRes.ok) {
          const err = await itemsRes.json().catch(() => ({}));
          return NextResponse.json(
            { error: err.detail || err.error || `Failed to fetch items: ${itemsRes.status}` },
            { status: itemsRes.status }
          );
        }
        const itemsData = await itemsRes.json();
        const items = itemsData?.items ?? [];
        handles.push(...extractHandlesFromItems(items));
        hasMore = (itemsData?.has_more ?? false) && items.length >= limit;
        page++;
        if (page > 200) break;
      }
    } else {
      // 2b. Paginate through members (dynamic)
      let start = 0;
      const limit = 100;
      let hasMore = true;
      while (hasMore) {
        const membersRes = await fetch(
          `${EXTERNAL_API_BASE}/audiences/${encodeURIComponent(audience_short_id)}/members?start=${start}&limit=${limit}&sort_by=quality_score_desc`,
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
        const batch = extractHandlesFromProfiles(profiles);
        handles.push(...batch);
        hasMore = profiles.length >= limit;
        start += limit;
        if (start > 20000) break;
      }
    }

    const uniqueHandles = [...new Set(handles)];

    if (uniqueHandles.length === 0) {
      return NextResponse.json(
        { error: "Audience has no members" },
        { status: 400 }
      );
    }

    // 3. Call send-bulk
    const bulkBody: Record<string, unknown> = {
      handles: uniqueHandles,
      message: String(message).trim(),
    };
    if (sender_x_id != null) bulkBody.sender_x_id = sender_x_id;

    const bulkRes = await fetch(`${EXTERNAL_API_BASE}/xdm/send-bulk`, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(bulkBody),
      signal: AbortSignal.timeout(60000),
    });

    if (!bulkRes.ok) {
      const err = await bulkRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.detail || err.error || err.message || `Send bulk failed: ${bulkRes.status}` },
        { status: bulkRes.status }
      );
    }

    const text = await bulkRes.text();
    const safeText = text.replace(/"(x_id|sender_x_id)"\s*:\s*(\d{16,})/g, '"$1": "$2"');
    const data = JSON.parse(safeText);

    return NextResponse.json({
      ...data,
      data: {
        ...data?.data,
        total_recipients: uniqueHandles.length,
      },
    });
  } catch (error: unknown) {
    console.error("Error sending DMs to audience:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send DMs to audience" },
      { status: 500 }
    );
  }
}
