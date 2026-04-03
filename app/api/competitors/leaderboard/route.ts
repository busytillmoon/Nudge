import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { following_handle, sort_by = 'followers_count_desc' } = body;

    if (!following_handle || !Array.isArray(following_handle) || following_handle.length === 0) {
      return NextResponse.json(
        { error: 'following_handle array is required' },
        { status: 400 }
      );
    }

    // Get API credentials from environment variables
    const apiKey = process.env.API_KEY || 'WfYu3ZzzTG4vxWaN0LH1b86HUF7Oz4PR5mriE6lf';
    const authToken = process.env.ACCESS_KEY || process.env.X_ALPHA_AUTH_TOKEN;

    if (!authToken) {
      console.error('Missing authorization token');
      return NextResponse.json(
        { 
          error: 'API credentials not configured',
          details: {
            authToken: authToken ? 'Present' : 'Missing',
          }
        },
        { status: 500 }
      );
    }

    const response = await fetch(
      'https://5rve3vmw9a.execute-api.eu-west-1.amazonaws.com/v1/following-and-mentions-leaderboard?start=0&limit=30',
      {
        method: 'POST',
        headers: {
          'Accept': 'application/json, text/plain, */*',
          'Authorization': authToken,
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'Referer': 'https://dopamyn.fun/',
          'source': 'web app',
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
        },
        body: JSON.stringify({
          following_handle,
          sort_by,
        }),
      }
    );

    if (!response.ok) {
      console.error(`Leaderboard API responded with status ${response.status}`);
      const errorText = await response.text();
      console.error('Error response:', errorText);
      return NextResponse.json(
        { error: `API request failed with status ${response.status}`, details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    return NextResponse.json(data, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  } catch (error) {
    console.error('Error fetching leaderboard data:', {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json(
      { 
        error: 'Failed to fetch leaderboard data',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

