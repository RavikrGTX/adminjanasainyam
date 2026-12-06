// The paper's editions: the Telangana main edition plus 10 district editions.
// The key is written into each PDF's caption as "edition=<key>" and read by
// the public site (janasainyam_new_demo, src/lib/edition-list.ts) – keep the
// two lists in sync.
import type { Lang } from './i18n';

export const EDITION_KEYS = [
  'main',
  'adilabad',
  'hyderabad',
  'karimnagar',
  'khammam',
  'mahabubnagar',
  'medak',
  'nalgonda',
  'nizamabad',
  'rangareddy',
  'warangal',
] as const;

export type EditionKey = (typeof EDITION_KEYS)[number];

export const EDITION_NAMES: Record<EditionKey, Record<Lang, string>> = {
  main: { te: 'తెలంగాణ ప్రధాన సంచిక', en: 'Telangana Main Edition' },
  adilabad: { te: 'ఆదిలాబాద్', en: 'Adilabad' },
  hyderabad: { te: 'హైదరాబాద్', en: 'Hyderabad' },
  karimnagar: { te: 'కరీంనగర్', en: 'Karimnagar' },
  khammam: { te: 'ఖమ్మం', en: 'Khammam' },
  mahabubnagar: { te: 'మహబూబ్‌నగర్', en: 'Mahabubnagar' },
  medak: { te: 'మెదక్', en: 'Medak' },
  nalgonda: { te: 'నల్గొండ', en: 'Nalgonda' },
  nizamabad: { te: 'నిజామాబాద్', en: 'Nizamabad' },
  rangareddy: { te: 'రంగారెడ్డి', en: 'Rangareddy' },
  warangal: { te: 'వరంగల్', en: 'Warangal' },
};

export function isEditionKey(value: unknown): value is EditionKey {
  return typeof value === 'string' && (EDITION_KEYS as readonly string[]).includes(value);
}

/** Caption key, or a district named in an older upload's region text; otherwise main. */
export function editionKeyFrom(key: string | undefined, region: string | undefined): EditionKey {
  if (isEditionKey(key)) return key;
  const text = (region ?? '').toLowerCase();
  if (text) {
    for (const k of EDITION_KEYS) {
      if (k === 'main') continue;
      if (text.includes(EDITION_NAMES[k].te) || text.includes(EDITION_NAMES[k].en.toLowerCase())) return k;
    }
  }
  return 'main';
}

/** Public-site address of an edition's paper (mirrors the site's slug rule). */
export function editionSlug(date: string, key: EditionKey): string {
  return key === 'main' ? date : `${date}-${key}`;
}
