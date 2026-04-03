import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const referralCode = request.nextUrl.searchParams.get("referral_code");
    if (!referralCode) {
      return NextResponse.json(
        { error: "referral_code query param is required" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${EXTERNAL_API_BASE}/user/apply-referral-code?referral_code=${encodeURIComponent(referralCode)}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        signal: AbortSignal.timeout(15000),
      }
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Error applying referral code:", error);
    return NextResponse.json(
      { error: "Failed to apply referral code" },
      { status: 500 }
    );
  }
}
