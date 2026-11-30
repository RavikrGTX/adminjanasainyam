import { NextResponse } from 'next/server';
import { createArticle, listArticles, refreshPublicSite } from '@/lib/articles';
import { errorResponse, parseArticleInput } from './_shared';

export async function GET() {
  try {
    return NextResponse.json({ articles: await listArticles() });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const input = parseArticleInput(await request.json().catch(() => null));
    if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });
    const article = await createArticle(input);
    if (article.status === 'publish') await refreshPublicSite(['articles']);
    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
