import { NextResponse } from 'next/server';
import { refreshPublicSite } from '@/lib/articles';
import { deleteVideo, updateVideo } from '@/lib/videos';
import { errorResponse } from '../../articles/_shared';
import { parseVideoInput } from '../_shared';

type Ctx = { params: Promise<{ id: string }> };

async function idFrom(ctx: Ctx): Promise<number | null> {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(request: Request, ctx: Ctx) {
  const id = await idFrom(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid video id' }, { status: 400 });
  try {
    const input = parseVideoInput(await request.json().catch(() => null));
    if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });
    const video = await updateVideo(id, input);
    // Refresh even for drafts: the video may just have been unpublished.
    await refreshPublicSite(['videos']);
    return NextResponse.json({ video });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const id = await idFrom(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid video id' }, { status: 400 });
  try {
    await deleteVideo(id);
    await refreshPublicSite(['videos']);
    return NextResponse.json({ success: true });
  } catch (err) {
    return errorResponse(err);
  }
}
