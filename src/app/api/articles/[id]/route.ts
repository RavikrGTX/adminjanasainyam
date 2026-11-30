import { NextResponse } from 'next/server';
import { deleteArticle, getArticle, refreshPublicSite, updateArticle } from '@/lib/articles';
import { errorResponse, parseArticleInput } from '../_shared';

type Ctx = { params: Promise<{ id: string }> };

async function idFrom(ctx: Ctx): Promise<number | null> {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_request: Request, ctx: Ctx) {
  const id = await idFrom(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid article id' }, { status: 400 });
  try {
    return NextResponse.json({ article: await getArticle(id) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const id = await idFrom(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid article id' }, { status: 400 });
  try {
    const input = parseArticleInput(await request.json().catch(() => null));
    if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });
    const article = await updateArticle(id, input);
    // Refresh even for drafts: the article may just have been unpublished.
    await refreshPublicSite(['articles']);
    return NextResponse.json({ article });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const id = await idFrom(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid article id' }, { status: 400 });
  try {
    await deleteArticle(id);
    await refreshPublicSite(['articles']);
    return NextResponse.json({ success: true });
  } catch (err) {
    return errorResponse(err);
  }
}
