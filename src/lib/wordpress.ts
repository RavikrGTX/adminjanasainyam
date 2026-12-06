import { Edition, SyncStatus, WordPressMediaItem } from './types';
import { EDITION_NAMES, editionKeyFrom, type EditionKey } from './editionCatalog';

export const WP_URL = (process.env.WORDPRESS_API_URL || 'https://lawngreen-wasp-141236.hostingersite.com')
  .trim()
  .replace(/\/+$/, '');
const WP_USER = (process.env.WORDPRESS_APP_USERNAME || '').trim();
const WP_PASS = (process.env.WORDPRESS_APP_PASSWORD || '').trim();

export function getAuthHeader(): string | null {
  if (!WP_USER || !WP_PASS || WP_USER === 'your_wp_username') {
    return null;
  }
  return `Basic ${Buffer.from(`${WP_USER}:${WP_PASS}`).toString('base64')}`;
}

export function isWordPressConfigured(): boolean {
  return Boolean(WP_USER && WP_PASS && WP_USER !== 'your_wp_username');
}

export async function pingWordPress(): Promise<SyncStatus> {
  const startTime = Date.now();
  try {
    const res = await fetch(`${WP_URL}/wp-json`, {
      method: 'GET',
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(6000),
    });
    const responseTimeMs = Date.now() - startTime;

    if (!res.ok) {
      return {
        online: false,
        responseTimeMs,
        authenticated: false,
        message: `సర్వర్ స్పందన లోపం (${res.status})`,
        lastChecked: new Date().toISOString(),
      };
    }

    // Check credentials if provided
    let authenticated = false;
    const authHeader = getAuthHeader();
    if (authHeader) {
      try {
        const authRes = await fetch(`${WP_URL}/wp-json/wp/v2/users/me`, {
          headers: { Authorization: authHeader },
          signal: AbortSignal.timeout(5000),
        });
        authenticated = authRes.ok;
      } catch {
        authenticated = false;
      }
    }

    return {
      online: true,
      responseTimeMs,
      authenticated,
      message: authenticated
        ? 'వర్డ్ప్రెస్ సర్వర్ సక్రియంగా ఉంది (కనెక్ట్ అయింది)'
        : 'వర్డ్ప్రెస్ సర్వర్ ఆన్‌లైన్ (API ఆధారాలు సెట్ చేయబడలేదు)',
      lastChecked: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'కనెక్షన్ విఫలమైంది';
    return {
      online: false,
      authenticated: false,
      message: `కనెక్షన్ లోపం: ${errorMessage}`,
      lastChecked: new Date().toISOString(),
    };
  }
}

// Caption format written by uploadToWordPress:
//   "edition_date=YYYY-MM-DD; pages=8; edition=karimnagar; region=కరీంనగర్"
function parseCaptionMeta(html?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!html) return out;
  const text = decodeEntities(html.replace(/<[^>]*>/g, ''));
  for (const part of text.split(';')) {
    const [k, ...v] = part.split('=');
    if (k && v.length) out[k.trim()] = v.join('=').trim();
  }
  if (out.edition_date && !/^\d{4}-\d{2}-\d{2}$/.test(out.edition_date)) delete out.edition_date;
  return out;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

// 11 editions a day: up to 3,000 PDFs (about 9 months) in the dashboard.
const MAX_PAGES = 30;
const MEDIA_FIELDS = 'id,date,slug,source_url,guid,title,caption,media_details,janasainyam_views';

async function fetchMediaPage(page: number): Promise<{ items: WordPressMediaItem[]; totalPages: number }> {
  const res = await fetch(
    `${WP_URL}/wp-json/wp/v2/media?mime_type=application/pdf&per_page=100&page=${page}&_fields=${MEDIA_FIELDS}`,
    { cache: 'no-store', signal: AbortSignal.timeout(15000) }
  );
  if (!res.ok) return { items: [], totalPages: 0 };
  const items: unknown = await res.json();
  return {
    items: Array.isArray(items) ? (items as WordPressMediaItem[]) : [],
    totalPages: Number(res.headers.get('x-wp-totalpages')) || 1,
  };
}

function toEdition(item: WordPressMediaItem): Edition {
  const mediumThumb = item.media_details?.sizes?.medium?.source_url;
  const fullThumb = item.media_details?.sizes?.full?.source_url;
  const meta = parseCaptionMeta(item.caption?.rendered);
  const edition = editionKeyFrom(meta.edition, meta.region);
  const pages = meta.pages ? parseInt(meta.pages, 10) : undefined;

  return {
    id: item.id,
    title: item.title?.rendered ? decodeEntities(item.title.rendered).trim() : 'జనసైన్యం దినపత్రిక',
    date: meta.edition_date || (item.date ? item.date.split('T')[0] : new Date().toISOString().split('T')[0]),
    edition,
    region: EDITION_NAMES[edition].te,
    pdfUrl: item.source_url || item.guid?.rendered,
    thumbnailUrl: mediumThumb || fullThumb || undefined,
    pageCount: pages && !Number.isNaN(pages) ? pages : undefined,
    fileName: item.slug || `edition-${item.id}.pdf`,
    fileSize: item.media_details?.filesize || 0,
    uploadedAt: item.date || new Date().toISOString(),
    views: typeof item.janasainyam_views === 'number' ? item.janasainyam_views : undefined,
    source: 'wordpress',
  };
}

export async function getWordPressEditions(): Promise<Edition[]> {
  try {
    const first = await fetchMediaPage(1);
    const pages = Math.min(first.totalPages, MAX_PAGES);
    const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchMediaPage(i + 2)));
    const seen = new Set<number>();
    return [first, ...rest]
      .flatMap((p) => p.items)
      .filter((item) => !seen.has(item.id) && seen.add(item.id))
      .map(toEdition);
  } catch (err) {
    console.error('Error fetching WordPress editions:', err);
    return [];
  }
}

export async function uploadToWordPress(
  fileBuffer: Buffer,
  fileName: string,
  title: string,
  meta: { date?: string; edition?: EditionKey; pageCount?: number } = {}
): Promise<Edition | null> {
  const authHeader = getAuthHeader();
  if (!authHeader) {
    return null;
  }

  try {
    const res = await fetch(`${WP_URL}/wp-json/wp/v2/media`, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Type': 'application/pdf',
      },
      body: new Uint8Array(fileBuffer),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn('WordPress media upload failed:', res.status, errText);
      return null;
    }

    const item: WordPressMediaItem = await res.json();

    // Set the title and store edition metadata in the caption. The public
    // e-paper site (janasainyam_new_demo, src/lib/editions.ts) reads this
    // exact "key=value; key=value" format – keep the two in sync.
    const captionParts = [
      meta.date && `edition_date=${meta.date}`,
      meta.pageCount && `pages=${meta.pageCount}`,
      meta.edition && `edition=${meta.edition}`,
      meta.edition && `region=${EDITION_NAMES[meta.edition].te}`,
    ].filter(Boolean);
    try {
      await fetch(`${WP_URL}/wp-json/wp/v2/media/${item.id}`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title,
          ...(captionParts.length ? { caption: captionParts.join('; ') } : {}),
        }),
      });
    } catch (e) {
      console.warn('Could not update title/metadata on WP item:', e);
    }

    const mediumThumb = item.media_details?.sizes?.medium?.source_url;
    const fullThumb = item.media_details?.sizes?.full?.source_url;

    return {
      id: item.id,
      title: title || item.title?.rendered,
      date: meta.date || (item.date ? item.date.split('T')[0] : new Date().toISOString().split('T')[0]),
      edition: meta.edition ?? 'main',
      region: EDITION_NAMES[meta.edition ?? 'main'].te,
      pdfUrl: item.source_url || item.guid?.rendered,
      thumbnailUrl: mediumThumb || fullThumb,
      fileName: fileName,
      fileSize: fileBuffer.length,
      uploadedAt: item.date || new Date().toISOString(),
      source: 'wordpress',
    };
  } catch (err) {
    console.error('Failed uploading to WordPress:', err);
    return null;
  }
}

export async function deleteFromWordPress(id: number | string): Promise<boolean> {
  const authHeader = getAuthHeader();
  if (!authHeader) return false;

  try {
    const res = await fetch(`${WP_URL}/wp-json/wp/v2/media/${id}?force=true`, {
      method: 'DELETE',
      headers: {
        Authorization: authHeader,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}
