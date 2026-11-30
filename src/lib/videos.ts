// Videos are WordPress posts in a dedicated "Videos" category. The post body
// is just the YouTube link (WordPress itself auto-embeds it); the excerpt is
// the description. The public site (janasainyam_new_demo, src/lib/videos.ts)
// reads the published ones. Articles exclude this category.
import { WordPressError, wp } from './articles';
import { parseYouTubeId, youTubeThumb, youTubeWatchUrl } from './youtube';

export const VIDEO_CATEGORY_SLUG = 'videos';
const VIDEO_CATEGORY_NAME = 'Videos';

export type VideoStatus = 'publish' | 'draft';

export interface Video {
  id: number;
  title: string;
  description: string;
  youtubeId: string | null;
  url: string;
  thumbnail: string | null;
  status: VideoStatus;
  date: string;
  modified: string;
  publicUrl: string | null;
}

export interface VideoInput {
  url: string;
  title: string;
  description: string;
  status: VideoStatus;
}

interface WpVideoPost {
  id: number;
  date: string;
  modified: string;
  date_gmt?: string;
  modified_gmt?: string;
  status: string;
  title: { raw?: string; rendered: string };
  excerpt: { raw?: string; rendered: string };
  content: { raw?: string; rendered: string };
}

let cachedCategoryId: number | null = null;

/** The "Videos" category id, created on first use. */
export async function getVideoCategoryId(): Promise<number> {
  if (cachedCategoryId) return cachedCategoryId;
  const found = await wp<{ id: number }[]>(`/categories?slug=${VIDEO_CATEGORY_SLUG}&_fields=id`);
  if (found[0]?.id) return (cachedCategoryId = found[0].id);
  const created = await wp<{ id: number }>('/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: VIDEO_CATEGORY_NAME, slug: VIDEO_CATEGORY_SLUG }),
  });
  return (cachedCategoryId = created.id);
}

function plain(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function toVideo(post: WpVideoPost): Video {
  const body = post.content.raw ?? post.content.rendered;
  const link = body.match(/https?:\/\/[^\s"'<>]+/)?.[0] ?? '';
  const youtubeId = parseYouTubeId(link);
  const site = process.env.PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  return {
    id: post.id,
    title: post.title.raw ?? plain(post.title.rendered),
    description: post.excerpt.raw ?? plain(post.excerpt.rendered),
    youtubeId,
    url: youtubeId ? youTubeWatchUrl(youtubeId) : link,
    thumbnail: youtubeId ? youTubeThumb(youtubeId) : null,
    status: post.status === 'publish' ? 'publish' : 'draft',
    date: post.date_gmt ? `${post.date_gmt}Z` : post.date,
    modified: post.modified_gmt ? `${post.modified_gmt}Z` : post.modified,
    publicUrl: post.status === 'publish' && site ? `${site}/videos/${post.id}` : null,
  };
}

const FIELDS = '_fields=id,date,date_gmt,modified,modified_gmt,status,title,excerpt,content';

export async function listVideos(): Promise<Video[]> {
  const cat = await getVideoCategoryId();
  const posts = await wp<WpVideoPost[]>(
    `/posts?context=edit&categories=${cat}&status=publish,draft,pending,future,private&per_page=100&orderby=date&order=desc&${FIELDS}`
  );
  return posts.map(toVideo);
}

async function getVideo(id: number): Promise<Video> {
  return toVideo(await wp<WpVideoPost>(`/posts/${id}?context=edit&${FIELDS}`));
}

async function toWpBody(input: VideoInput) {
  const id = parseYouTubeId(input.url);
  if (!id) throw new WordPressError('Not a valid YouTube link', 400);
  return {
    title: input.title.trim(),
    excerpt: input.description.trim(),
    // A bare URL on its own line: WordPress turns it into an embed.
    content: youTubeWatchUrl(id),
    status: input.status,
    categories: [await getVideoCategoryId()],
  };
}

export async function createVideo(input: VideoInput): Promise<Video> {
  const created = await wp<WpVideoPost>('/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(await toWpBody(input)),
  });
  return getVideo(created.id);
}

export async function updateVideo(id: number, input: VideoInput): Promise<Video> {
  await wp(`/posts/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(await toWpBody(input)),
  });
  return getVideo(id);
}

/** Moves the post to the WordPress trash (recoverable from wp-admin). */
export async function deleteVideo(id: number): Promise<void> {
  await wp(`/posts/${id}`, { method: 'DELETE' });
}

export interface YouTubeInfo {
  youtubeId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

/** Title + channel via YouTube's public oEmbed endpoint (no API key). */
export async function lookupYouTube(url: string): Promise<YouTubeInfo> {
  const id = parseYouTubeId(url);
  if (!id) throw new WordPressError('Not a valid YouTube link', 400);
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(youTubeWatchUrl(id))}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res) throw new WordPressError('Could not reach YouTube', 502);
  if (res.status === 401 || res.status === 403) {
    throw new WordPressError('This video is private or does not allow embedding', 400);
  }
  if (!res.ok) throw new WordPressError('Video not found on YouTube', 404);
  const data = (await res.json()) as { title?: string; author_name?: string };
  return { youtubeId: id, title: data.title ?? '', channel: data.author_name ?? '', thumbnail: youTubeThumb(id) };
}
