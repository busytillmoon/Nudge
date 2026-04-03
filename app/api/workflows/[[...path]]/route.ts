import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  process.env.NEXT_PUBLIC_TRENDSAGE_API_URL ||
  "https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com";

async function proxy(request: NextRequest, method: string, path: string[]) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Authorization header is required" },
      { status: 401 },
    );
  }

  const search = request.nextUrl.search || "";
  const targetPath = path.length ? `/${path.join("/")}` : "";
  const url = `${EXTERNAL_API_BASE}/workflows${targetPath}${search}`;

  const headers: Record<string, string> = {
    Authorization: authHeader,
    Accept: "application/json",
  };

  let body: string | undefined;
  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    body = await request.text();
  }

  const response = await fetch(url, {
    method,
    headers,
    body,
    signal: AbortSignal.timeout(30000),
  });

  const text = await response.text();
  return new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const params = await context.params;
  return proxy(request, "GET", params.path || []);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const params = await context.params;
  return proxy(request, "POST", params.path || []);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const params = await context.params;
  return proxy(request, "PATCH", params.path || []);
}
