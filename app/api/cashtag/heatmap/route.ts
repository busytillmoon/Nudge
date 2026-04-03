import { NextRequest, NextResponse } from 'next/server';
import { getCashtagLeaderboardHeatmap } from '@/lib/cashtag';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Extract parameters from query string
    const start = searchParams.get('start');
    const limit = searchParams.get('limit');
    const requestedDataParam = searchParams.get('requestedData');
    
    if (!start || !limit) {
      return NextResponse.json(
        { error: 'start and limit parameters are required' },
        { status: 400 }
      );
    }

    let requestedData;
    try {
      requestedData = requestedDataParam ? JSON.parse(requestedDataParam) : {};
    } catch (error) {
      console.error('Invalid requestedData JSON format:', error);
      return NextResponse.json(
        { error: 'Invalid requestedData JSON format' },
        { status: 400 }
      );
    }

    const params = {
      requestedData,
      start: parseInt(start),
      limit: parseInt(limit),
    };

    const data = await getCashtagLeaderboardHeatmap(params);
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Cashtag heatmap API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch heatmap data' },
      { status: 500 }
    );
  }
}
