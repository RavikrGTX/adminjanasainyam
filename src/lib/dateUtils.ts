const TELUGU_MONTHS = [
  'జనవరి',
  'ఫిబ్రవరి',
  'మార్చి',
  'ఏప్రిల్',
  'మే',
  'జూన్',
  'జూలై',
  'ఆగస్టు',
  'సెప్టెంబర్',
  'అక్టోబర్',
  'నవంబర్',
  'డిసెంబర్',
];

const TELUGU_DAYS = [
  'ఆదివారం',
  'సోమవారం',
  'మంగళవారం',
  'బుధవారం',
  'గురువారం',
  'శుక్రవారం',
  'శనివారం',
];

const TELUGU_DIGITS = ['౦', '౧', '౨', '౩', '౪', '౫', '౬', '౭', '౮', '౯'];

export function toTeluguDigits(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => TELUGU_DIGITS[parseInt(d, 10)]);
}

export function formatTeluguDate(dateStr: string): string {
  try {
    const d = toDate(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const day = d.getDate();
    const month = TELUGU_MONTHS[d.getMonth()];
    const year = d.getFullYear();
    const dayName = TELUGU_DAYS[d.getDay()];

    return `${day} ${month} ${year}, ${dayName}`;
  } catch {
    return dateStr;
  }
}

export function formatShortTeluguDate(dateStr: string): string {
  try {
    const d = toDate(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const day = d.getDate();
    const month = TELUGU_MONTHS[d.getMonth()];
    const year = d.getFullYear();

    return `${day} ${month} ${year}`;
  } catch {
    return dateStr;
  }
}

export function formatEnglishDate(dateStr: string): string {
  try {
    const d = toDate(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * YYYY-MM-DD in the browser's local timezone.
 * (toISOString() uses UTC, which in IST gives *yesterday* before 5:30 AM —
 * exactly when the morning edition is usually uploaded.)
 */
export function toLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d: Date, days: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Parse YYYY-MM-DD as a local date (not UTC midnight). */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date(dateStr);
  return new Date(y, m - 1, d);
}

const TELUGU_SHORT_DAYS = ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'];
const EN_SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function shortDayName(d: Date, lang: 'te' | 'en'): string {
  return (lang === 'te' ? TELUGU_SHORT_DAYS : EN_SHORT_DAYS)[d.getDay()];
}

export function monthName(monthIndex: number, lang: 'te' | 'en'): string {
  if (lang === 'te') return TELUGU_MONTHS[monthIndex];
  return new Date(2000, monthIndex, 1).toLocaleDateString('en-IN', { month: 'long' });
}

export function formatRelativeTime(iso: string, lang: 'te' | 'en'): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (isNaN(diffMs)) return '';
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return lang === 'te' ? 'ఇప్పుడే' : 'just now';
  if (mins < 60) return lang === 'te' ? `${mins} ని. క్రితం` : `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return lang === 'te' ? `${hrs} గం. క్రితం` : `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  return lang === 'te' ? `${days} రోజుల క్రితం` : `${days} days ago`;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 MB';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}


function toDate(dateStr: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? parseLocalDate(dateStr) : new Date(dateStr);
}
