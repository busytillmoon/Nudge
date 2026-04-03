import { NextRequest, NextResponse } from 'next/server';

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || 'https://api.dopamyn.fun';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const filter = searchParams.get('filter') || 'owned';
  const type = searchParams.get('type') || 'account';

  const authHeader = request.headers.get('Authorization');
  if (!authHeader) {
    return NextResponse.json(
      { error: 'Authorization header is required' },
      { status: 401 }
    );
  }

  try {
    const response = await fetch(
      `${EXTERNAL_API_BASE}/watchlists/list?filter=${filter}&type=${type}`,
      {
        method: 'GET',
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(15000),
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
    console.error('Error fetching watchlist list:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch watchlist list',
      },
      { status: 500 }
    );
  }
}
