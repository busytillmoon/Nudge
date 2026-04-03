import { NextRequest, NextResponse } from 'next/server';

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || 'https://api.dopamyn.fun';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const shortId = searchParams.get('short_id');

  if (!shortId) {
    return NextResponse.json(
      { error: 'short_id parameter is required' },
      { status: 400 }
    );
  }

  const authHeader = request.headers.get('Authorization');
  if (!authHeader) {
    return NextResponse.json(
      { error: 'Authorization header is required' },
      { status: 401 }
    );
  }

  try {
    const response = await fetch(
      `${EXTERNAL_API_BASE}/watchlists/get?short_id=${shortId}`,
      {
        method: 'GET',
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || errorData.error || `HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching watchlist data:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch watchlist data',
      },
      { status: 500 }
    );
  }
}
