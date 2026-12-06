// Editor details shown on the public site's home page. Stored in WordPress
// by the "Janasainyam Tools" plugin (wordpress-plugin/janasainyam-tools).
import { WP_URL, getAuthHeader } from './wordpress';

export interface EditorSettings {
  editor_name: string;
  editor_title: string;
  editor_photo: string;
  editor_message: string;
}

export const EMPTY_EDITOR: EditorSettings = { editor_name: '', editor_title: '', editor_photo: '', editor_message: '' };

export class PluginMissingError extends Error {
  constructor() {
    super('The "Janasainyam Tools" WordPress plugin is not installed or active');
  }
}

export async function getEditorSettings(): Promise<EditorSettings> {
  const res = await fetch(`${WP_URL}/wp-json/janasainyam/v1/settings`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 404) throw new PluginMissingError();
  if (!res.ok) throw new Error(`WordPress error ${res.status}`);
  return { ...EMPTY_EDITOR, ...(await res.json()) };
}

export async function saveEditorSettings(input: EditorSettings): Promise<EditorSettings> {
  const auth = getAuthHeader();
  if (!auth) throw new Error('WordPress credentials are not configured');
  const body: EditorSettings = {
    editor_name: input.editor_name.trim().slice(0, 120),
    editor_title: input.editor_title.trim().slice(0, 160),
    editor_photo: input.editor_photo.trim(),
    editor_message: input.editor_message.trim().slice(0, 600),
  };
  const res = await fetch(`${WP_URL}/wp-json/janasainyam/v1/settings`, {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 404) throw new PluginMissingError();
  if (!res.ok) throw new Error(`WordPress error ${res.status}`);
  return { ...EMPTY_EDITOR, ...(await res.json()) };
}
