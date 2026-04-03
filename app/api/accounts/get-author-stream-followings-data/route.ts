import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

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

        const url = `https://api.x-alpha.ai/accounts/get-author-stream-followings-data`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Accept': 'application/json, text/plain, */*',
                'Authorization': authToken as string,
                'Content-Type': 'application/json',
                'api-key': apiKey as string,
                'Referer': 'https://dopamyn.fun/',
                'source': 'web app',
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            console.error(`X-Alpha API responded with status ${response.status}`);
            return NextResponse.json(
                { error: `API request failed with status ${response.status}` },
                { status: response.status }
            );
        }

        const data = await response.json();
        
        // The upstream API returns an array directly, not { result: [] }
        // We need to wrap it in the expected format
        const isArray = Array.isArray(data);
        const resultArray = isArray ? data : (data.result || []);
        
        const wrappedData = {
            result: resultArray,
            is_more_data: resultArray.length >= (body.limit || 10),
            author_handles: resultArray.map((item: any) => item.following_handle).filter(Boolean)
        };

        return NextResponse.json(wrappedData, {
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            },
        });
    } catch (error) {
        console.error('Error fetching stream followings:', {
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
        });
        return NextResponse.json(
            {
                error: 'Failed to fetch stream followings',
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
