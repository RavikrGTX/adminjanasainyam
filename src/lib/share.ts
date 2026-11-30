import { Edition } from './types';

export function editionAbsoluteUrl(edition: Edition): string {
  if (edition.pdfUrl.startsWith('http')) return edition.pdfUrl;
  return `${window.location.origin}${edition.pdfUrl}`;
}

export async function copyEditionLink(edition: Edition): Promise<boolean> {
  const url = editionAbsoluteUrl(edition);
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    // Clipboard API is unavailable on plain-http LAN addresses; fall back.
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function whatsappShareUrl(edition: Edition, dateLabel: string): string {
  const text = `📰 ${edition.title}\n${dateLabel}\n\n${editionAbsoluteUrl(edition)}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
