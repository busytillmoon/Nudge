import { NextRequest, NextResponse } from "next/server";
import { getProjectDnaApiBaseUrl } from "@/features/project/api/project-dna";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const keys = req.nextUrl.searchParams
    .get("keys")
    ?.split(",")
    .map((k) => k.trim())
    .filter(Boolean) ?? [];

  const upstream = await fetch(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(handle)}`,
    { next: { revalidate: 300 } } as RequestInit,
  );

  if (upstream.status === 404) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (!upstream.ok) {
    return NextResponse.json({ error: "upstream_error" }, { status: 502 });
  }

  const payload = (await upstream.json()) as {
    project?: { handle?: string | null } | null;
    summary?: {
      summaryJson?: Record<string, unknown> | null;
      generatedAt?: string | null;
    } | null;
  };

  const summaryJson = payload.summary?.summaryJson;
  if (!summaryJson || typeof summaryJson !== "object") {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const lastUpdated: string | null = payload.summary?.generatedAt ?? null;
  const picked =
    keys.length > 0
      ? Object.fromEntries(
          keys
            .filter((k) => k in summaryJson)
            .map((k) => [k, summaryJson[k]]),
        )
      : summaryJson;

  return NextResponse.json({
    handle: payload.project?.handle ?? handle,
    last_updated: lastUpdated,
    ...picked,
  });
}
