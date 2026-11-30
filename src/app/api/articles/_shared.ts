import { NextResponse } from 'next/server';
import { ArticleInput, WordPressError } from '@/lib/articles';

export function errorResponse(err: unknown) {
  const status = err instanceof WordPressError ? err.status : 500;
  const message = err instanceof Error ? err.message : 'Request failed';
  return NextResponse.json({ error: message }, { status });
}

/** Validates the editor's JSON body. Returns an error message or the input. */
export function parseArticleInput(body: unknown): ArticleInput | string {
  if (!body || typeof body !== 'object') return 'Invalid request';
  const b = body as Record<string, unknown>;
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const content = typeof b.content === 'string' ? b.content : '';
  const status = b.status === 'publish' ? 'publish' : 'draft';
  if (!title) return 'Title is required';
  if (title.length > 300) return 'Title is too long';
  if (status === 'publish' && !content.replace(/<[^>]*>|&nbsp;|\s/g, '')) return 'Article body is empty';

  const categoryIds = Array.isArray(b.categoryIds)
    ? b.categoryIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
    : [];
  const featured = Number(b.featuredMediaId);

  return {
    title,
    excerpt: typeof b.excerpt === 'string' ? b.excerpt.slice(0, 600) : '',
    content,
    status,
    categoryIds,
    featuredMediaId: Number.isInteger(featured) && featured > 0 ? featured : null,
  };
}
