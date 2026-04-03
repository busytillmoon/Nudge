import { NextResponse } from "next/server";
import { fetchProjectDnaSummaryFromService } from "@/features/project/api/project-dna";

type RouteContext = {
  params: Promise<{
    handle: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { handle } = await context.params;
    const normalizedHandle = handle?.trim().replace(/^@/, "").toLowerCase();

    if (!normalizedHandle) {
      return NextResponse.json(
        { error: "Project handle is required" },
        { status: 400 }
      );
    }

    const summary = await fetchProjectDnaSummaryFromService(normalizedHandle);

    if (!summary) {
      return NextResponse.json(
        { error: `No Project DNA found for ${normalizedHandle}` },
        { status: 404 }
      );
    }

    return NextResponse.json(summary);
  } catch (error: unknown) {
    console.error("Error fetching project DNA:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch Project DNA",
      },
      { status: 500 }
    );
  }
}
