import { NextRequest, NextResponse } from "next/server";
import { getProjectDnaApiBaseUrl } from "@/features/project/api/project-dna";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;

  const upstream = await fetch(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(handle)}/refresh`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestedBy: "agent" }),
    },
  );

  return NextResponse.json(await upstream.json(), { status: upstream.status });
}
