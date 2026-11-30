import { NextResponse } from 'next/server';
import { lookupYouTube } from '@/lib/videos';
import { errorResponse } from '../../articles/_shared';

/** GET /api/videos/lookup?url=… → title, channel and thumbnail of a YouTube link. */
export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get('url') || '';
  try {
    return NextResponse.json({ info: await lookupYouTube(url) });
  } catch (err) {
    return errorResponse(err);
  }
}
