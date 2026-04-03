import { NextRequest, NextResponse } from "next/server";
import { getProjectDnaApiBaseUrl } from "@/features/project/api/project-dna";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const body = await req.json().catch(() => ({}));

  const upstream = await fetch(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(handle)}/curate-section`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  return NextResponse.json(await upstream.json(), { status: upstream.status });
}
