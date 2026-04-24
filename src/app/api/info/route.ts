import { NextResponse } from 'next/server';
import { getVideoInfo } from '@/lib/ytdlp';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  try {
    const info = await getVideoInfo(url);
    return NextResponse.json(info);
  } catch (error: any) {
    console.error('Error fetching video info:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch video info' }, { status: 500 });
  }
}
