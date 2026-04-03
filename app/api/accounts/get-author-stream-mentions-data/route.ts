import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const queryString = searchParams.toString();

        // Get API credentials from environment variables
        const apiKey = process.env.API_KEY;
        const authToken = process.env.X_ALPHA_AUTH_TOKEN;

        if (!apiKey || !authToken) {
            console.error('Missing X-Alpha API credentials');
            return NextResponse.json(
                {
                    error: 'API credentials not configured',
                    details: {
                        apiKey: apiKey ? 'Present' : 'Missing',
                        authToken: authToken ? 'Present' : 'Missing',
                    }
                },
                { status: 500 }
            );
        }

        const url = `https://api.x-alpha.ai/accounts/get-author-stream-mentions-data?${queryString}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json, text/plain, */*',
                'Authorization': authToken as string,
                'Content-Type': 'application/json',
                'api-key': apiKey as string,
                'Referer': 'https://dopamyn.fun/',
                'source': 'web app',
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
            },
        });

        if (!response.ok) {
            console.error(`X-Alpha API responded with status ${response.status}`);
            return NextResponse.json(
                { error: `API request failed with status ${response.status}` },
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
        console.error('Error fetching stream mentions:', {
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
        });
        return NextResponse.json(
            {
                error: 'Failed to fetch stream mentions',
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
