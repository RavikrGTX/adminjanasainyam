import type { VideoInput } from '@/lib/videos';
import { parseYouTubeId } from '@/lib/youtube';

/** Validates the video form's JSON body. Returns an error message or the input. */
export function parseVideoInput(body: unknown): VideoInput | string {
  if (!body || typeof body !== 'object') return 'Invalid request';
  const b = body as Record<string, unknown>;
  const url = typeof b.url === 'string' ? b.url.trim() : '';
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (!parseYouTubeId(url)) return 'Not a valid YouTube link';
  if (!title) return 'Title is required';
  if (title.length > 300) return 'Title is too long';
  return {
    url,
    title,
    description: typeof b.description === 'string' ? b.description.slice(0, 1000) : '',
    status: b.status === 'draft' ? 'draft' : 'publish',
  };
}
