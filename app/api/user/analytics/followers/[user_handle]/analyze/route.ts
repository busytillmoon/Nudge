import { NextRequest, NextResponse } from 'next/server';

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || 'https://api.dopamyn.fun';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ user_handle: string }> }
) {
  try {
    const { user_handle } = await params;
    // Get the authorization header from the incoming request
    const authHeader = request.headers.get('authorization');
    const url = `${EXTERNAL_API_BASE}/user/analytics/followers/${encodeURIComponent(
      user_handle
    )}/analyze`;

    if (!authHeader) {
      return NextResponse.json(
        { error: 'Authorization header is required' },
        { status: 401 }
      );
    }

    // Forward the request to the backend API
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(30000), // 30 second timeout
    });

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json(
          { error: 'Authentication failed - token may be invalid or expired' },
          { status: 401 }
        );
      }
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || errorData.error || `HTTP ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error creating follower analysis job:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create follower analysis job' },
      { status: error.response?.status || 500 }
    );
  }
}
