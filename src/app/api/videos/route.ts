import { NextResponse } from 'next/server';
import { refreshPublicSite } from '@/lib/articles';
import { createVideo, listVideos } from '@/lib/videos';
import { errorResponse } from '../articles/_shared';
import { parseVideoInput } from './_shared';

export async function GET() {
  try {
    return NextResponse.json({ videos: await listVideos() });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const input = parseVideoInput(await request.json().catch(() => null));
    if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });
    const video = await createVideo(input);
    if (video.status === 'publish') await refreshPublicSite(['videos']);
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
