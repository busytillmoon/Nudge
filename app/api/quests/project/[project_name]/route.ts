import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ project_name: string }> }
) {
  const { project_name } = await params;
  return NextResponse.json(
    {
      success: false,
      error: `Project quests API is not implemented for ${project_name}`,
    },
    { status: 501 }
  );
}
