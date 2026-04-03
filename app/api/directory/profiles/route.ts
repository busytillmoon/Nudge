import { NextRequest, NextResponse } from 'next/server';

const CREDBUZZ_API_URL = process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || 'http://localhost:8000';
const DIRECTORY_UPSTREAM_TIMEOUT_MS = 12000;
const DIRECTORY_UPSTREAM_MAX_ATTEMPTS = 2;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchDirectoryProfilesWithRetry(upstreamUrl: string, authHeader: string) {
  let lastError: Error | null = null;
  let lastStatus = 500;
  let lastBody = '';

  for (let attempt = 1; attempt <= DIRECTORY_UPSTREAM_MAX_ATTEMPTS; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DIRECTORY_UPSTREAM_TIMEOUT_MS);

    try {
      const response = await fetch(upstreamUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: authHeader,
        },
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) {
        return response;
      }

      lastStatus = response.status;
      lastBody = await response.text();

      if (attempt === DIRECTORY_UPSTREAM_MAX_ATTEMPTS || (response.status !== 504 && response.status < 500)) {
        return {
          ok: false,
          status: lastStatus,
          body: lastBody,
        } as const;
      }
    } catch (error) {
      clearTimeout(timeout);
      lastError = error instanceof Error ? error : new Error('Unknown upstream request failure');

      if (attempt === DIRECTORY_UPSTREAM_MAX_ATTEMPTS) {
        break;
      }
    }

    await sleep(350 * attempt);
  }

  throw lastError ?? new Error(`Upstream request failed with status ${lastStatus}${lastBody ? `: ${lastBody}` : ''}`);
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Authorization header is required' },
        { status: 401 }
      );
    }
    if (!authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Invalid authorization header format' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const upstreamUrl = `${CREDBUZZ_API_URL}/directory/profiles${queryString ? `?${queryString}` : ''}`;
    const response = await fetchDirectoryProfilesWithRetry(upstreamUrl, authHeader);

    if (!response.ok) {
      const errorText = 'body' in response ? response.body : await response.text();
      console.error('Directory profiles upstream error:', response.status, errorText);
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
    console.error('Error fetching directory profiles:', {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json(
      {
        error: 'Failed to fetch directory profiles',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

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
