// News articles, stored as WordPress posts. The public e-paper site
// (janasainyam_new_demo, src/lib/articles.ts) reads the published ones.
import { WP_URL, getAuthHeader } from './wordpress';
import { getVideoCategoryId, VIDEO_CATEGORY_SLUG } from './videos';

export type ArticleStatus = 'publish' | 'draft';

export interface ArticleCategory {
  id: number;
  name: string;
  slug: string;
  count?: number;
}

export interface Article {
  id: number;
  title: string;
  /** Plain-text summary shown on cards. */
  excerpt: string;
  /** Body HTML as written in the editor. */
  content: string;
  status: ArticleStatus;
  date: string;
  modified: string;
  link: string;
  /** Article page on the public site (needs PUBLIC_SITE_URL). */
  publicUrl: string | null;
  categories: ArticleCategory[];
  featuredImage: { id: number; url: string } | null;
}

export interface ArticleInput {
  title: string;
  excerpt: string;
  content: string;
  status: ArticleStatus;
  categoryIds: number[];
  featuredMediaId: number | null;
}

export class WordPressError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

interface WpPost {
  id: number;
  date: string;
  modified: string;
  // UTC versions – `date`/`modified` are WordPress-local time with no zone.
  date_gmt?: string;
  modified_gmt?: string;
  status: string;
  link: string;
  title: { raw?: string; rendered: string };
  excerpt: { raw?: string; rendered: string };
  content: { raw?: string; rendered: string };
  featured_media: number;
  categories: number[];
  _embedded?: {
    'wp:featuredmedia'?: Array<{ id: number; source_url?: string; media_details?: { sizes?: Record<string, { source_url: string }> } }>;
    'wp:term'?: Array<Array<{ id: number; name: string; slug: string; taxonomy: string }>>;
  };
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8217;/g, '’')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function wp<T>(path: string, init: RequestInit = {}): Promise<T> {
  const auth = getAuthHeader();
  if (!auth) throw new WordPressError('WordPress credentials are not configured', 503);

  const res = await fetch(`${WP_URL}/wp-json/wp/v2${path}`, {
    ...init,
    headers: { Authorization: auth, ...(init.headers || {}) },
    cache: 'no-store',
    signal: init.signal ?? AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    let message = `WordPress error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) message = stripTags(String(body.message));
    } catch {
      // keep default message
    }
    throw new WordPressError(message, res.status === 404 ? 404 : 502);
  }
  return res.json() as Promise<T>;
}

function toArticle(post: WpPost): Article {
  const media = post._embedded?.['wp:featuredmedia']?.[0];
  const terms = (post._embedded?.['wp:term'] || []).flat().filter((t) => t.taxonomy === 'category' && t.slug !== 'uncategorized' && t.slug !== VIDEO_CATEGORY_SLUG);
  const mediaUrl = media?.media_details?.sizes?.medium_large?.source_url || media?.source_url;

  return {
    id: post.id,
    title: post.title.raw ?? stripTags(post.title.rendered),
    excerpt: post.excerpt.raw ?? stripTags(post.excerpt.rendered),
    content: post.content.raw ?? post.content.rendered,
    status: post.status === 'publish' ? 'publish' : 'draft',
    date: post.date_gmt ? `${post.date_gmt}Z` : post.date,
    modified: post.modified_gmt ? `${post.modified_gmt}Z` : post.modified,
    link: post.link,
    publicUrl:
      post.status === 'publish' && process.env.PUBLIC_SITE_URL
        ? `${process.env.PUBLIC_SITE_URL.trim().replace(/\/+$/, '')}/articles/${post.id}`
        : null,
    categories: terms.map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
    featuredImage: post.featured_media && mediaUrl ? { id: post.featured_media, url: mediaUrl } : null,
  };
}

const EMBED = '_embed=wp:featuredmedia,wp:term';

export async function listArticles(): Promise<Article[]> {
  // Videos are posts too (see videos.ts) – keep them out of the articles list.
  const videoCat = await getVideoCategoryId();
  const posts = await wp<WpPost[]>(
    `/posts?context=edit&categories_exclude=${videoCat}&status=publish,draft,pending,future,private&per_page=100&orderby=modified&order=desc&${EMBED}`
  );
  return posts.map(toArticle);
}

export async function getArticle(id: number): Promise<Article> {
  return toArticle(await wp<WpPost>(`/posts/${id}?context=edit&${EMBED}`));
}

function toWpBody(input: ArticleInput) {
  return {
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content,
    status: input.status,
    // WordPress puts posts without a category into "Uncategorized".
    categories: input.categoryIds,
    featured_media: input.featuredMediaId ?? 0,
  };
}

export async function createArticle(input: ArticleInput): Promise<Article> {
  const created = await wp<WpPost>('/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toWpBody(input)),
  });
  return getArticle(created.id);
}

export async function updateArticle(id: number, input: ArticleInput): Promise<Article> {
  await wp<WpPost>(`/posts/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toWpBody(input)),
  });
  return getArticle(id);
}

/** Moves the post to the WordPress trash (recoverable from wp-admin). */
export async function deleteArticle(id: number): Promise<void> {
  await wp(`/posts/${id}`, { method: 'DELETE' });
}

export async function listCategories(): Promise<ArticleCategory[]> {
  const cats = await wp<ArticleCategory[]>('/categories?per_page=100&orderby=name&_fields=id,name,slug,count');
  return cats.filter((c) => c.slug !== 'uncategorized' && c.slug !== VIDEO_CATEGORY_SLUG);
}

export async function createCategory(name: string): Promise<ArticleCategory> {
  const cat = await wp<ArticleCategory>('/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: name.trim() }),
  });
  return { id: cat.id, name: cat.name, slug: cat.slug };
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export async function uploadImage(file: File): Promise<{ id: number; url: string }> {
  if (!IMAGE_TYPES.has(file.type)) throw new WordPressError('Only JPG, PNG, WebP or GIF images', 400);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'image.jpg';
  const media = await wp<{ id: number; source_url: string; media_details?: { sizes?: Record<string, { source_url: string }> } }>(
    '/media',
    {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'Content-Disposition': `attachment; filename="${safeName}"` },
      body: Buffer.from(await file.arrayBuffer()),
      signal: AbortSignal.timeout(60000),
    }
  );
  const sizes = media.media_details?.sizes;
  return { id: media.id, url: sizes?.large?.source_url || media.source_url };
}

/**
 * Asks the public site to drop its cached articles so changes show at once.
 * Optional: without PUBLIC_SITE_URL / REVALIDATE_SECRET the site still picks
 * changes up within about a minute.
 */
export async function refreshPublicSite(tags: string[]): Promise<void> {
  const site = process.env.PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!site || !secret) return;
  try {
    await fetch(`${site}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.warn('Could not refresh public site cache:', err);
  }
}
