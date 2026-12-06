import fs from 'fs';
import path from 'path';
import { Edition } from './types';
import { EDITION_NAMES, type EditionKey } from './editionCatalog';
import { getWordPressEditions, uploadToWordPress, deleteFromWordPress, isWordPressConfigured } from './wordpress';

// WordPress is the source of truth. The local JSON cache + uploads folder are
// a best-effort extra for local development: production hosts (Vercel etc.)
// have a read-only filesystem, so every disk operation here must never throw.
const DATA_DIR = path.join(process.cwd(), 'data');
const EDITIONS_FILE = path.join(DATA_DIR, 'editions.json');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads', 'editions');

function tryWriteJson(list: Edition[]): boolean {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(EDITIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

export function getLocalEditions(): Edition[] {
  try {
    if (!fs.existsSync(EDITIONS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(EDITIONS_FILE, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalEdition(edition: Edition): void {
  const list = getLocalEditions();
  const idx = list.findIndex((e) => String(e.id) === String(edition.id));
  if (idx >= 0) list[idx] = edition;
  else list.unshift(edition);
  tryWriteJson(list);
}

export function deleteLocalEdition(id: string | number): boolean {
  const list = getLocalEditions();
  const target = list.find((e) => String(e.id) === String(id));
  if (!target) return false;

  if (target.source === 'local' && target.pdfUrl.startsWith('/uploads/')) {
    try {
      fs.unlinkSync(path.join(process.cwd(), 'public', target.pdfUrl));
    } catch {
      /* file already gone or read-only disk */
    }
  }

  tryWriteJson(list.filter((e) => String(e.id) !== String(id)));
  return true;
}

// Unified list: WordPress items, enriched with any locally cached metadata.
export async function getAllEditions(): Promise<Edition[]> {
  const wpList = await getWordPressEditions();
  const localList = getLocalEditions();
  const localById = new Map(localList.map((e) => [String(e.id), e]));

  const combined: Edition[] = [];
  const seen = new Set<string>();

  for (const wp of wpList) {
    const cached = localById.get(String(wp.id));
    combined.push(cached ? { ...wp, ...cached, source: 'wordpress' } : wp);
    seen.add(String(wp.id));
  }

  // Local-only uploads (dev fallback). Skip stale cache entries for WordPress
  // items that no longer exist there.
  for (const item of localList) {
    if (seen.has(String(item.id))) continue;
    if (item.source === 'wordpress' && isWordPressConfigured()) continue;
    combined.push(item);
  }

  combined.sort((a, b) => {
    const da = new Date(a.date || a.uploadedAt).getTime();
    const db = new Date(b.date || b.uploadedAt).getTime();
    return db - da;
  });

  return combined;
}

// Save uploaded PDF (WordPress first, local disk only as a dev fallback)
export async function createEdition({
  fileBuffer,
  fileName,
  title,
  date,
  edition,
  pageCount,
}: {
  fileBuffer: Buffer;
  fileName: string;
  title: string;
  date: string;
  edition: EditionKey;
  pageCount?: number;
}): Promise<{ edition: Edition; storage: 'wordpress' | 'local' }> {
  const region = EDITION_NAMES[edition].te;
  const wpResult = await uploadToWordPress(fileBuffer, fileName, title, { date, edition, pageCount });
  if (wpResult) {
    const finalEdition: Edition = {
      ...wpResult,
      date: date || wpResult.date,
      edition,
      region,
      pageCount,
    };
    saveLocalEdition(finalEdition);
    return { edition: finalEdition, storage: 'wordpress' };
  }

  const cleanFileName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOADS_DIR, cleanFileName), fileBuffer);
  } catch {
    throw new Error('వర్డ్‌ప్రెస్‌కు అప్‌లోడ్ విఫలమైంది (WordPress upload failed — check the WordPress credentials)');
  }

  const localEdition: Edition = {
    id: `local-${Date.now()}`,
    title: title || 'జనసైన్యం దినపత్రిక',
    date: date || new Date().toISOString().split('T')[0],
    edition,
    region,
    pdfUrl: `/uploads/editions/${cleanFileName}`,
    fileName: cleanFileName,
    fileSize: fileBuffer.length,
    pageCount,
    uploadedAt: new Date().toISOString(),
    source: 'local',
  };

  saveLocalEdition(localEdition);
  return { edition: localEdition, storage: 'local' };
}

export async function removeEdition(id: string | number): Promise<boolean> {
  const localDeleted = deleteLocalEdition(id);
  if (String(id).startsWith('local-')) return localDeleted;
  const wpDeleted = await deleteFromWordPress(id);
  return wpDeleted || localDeleted;
}
