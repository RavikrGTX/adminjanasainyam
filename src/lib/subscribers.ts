// Email subscribers collected on the public site, stored in WordPress by the
// "Janasainyam Tools" plugin (wordpress-plugin/janasainyam-tools).
import { WP_URL, getAuthHeader } from './wordpress';
import { PluginMissingError } from './editorSettings';

export interface Subscriber {
  id: number;
  email: string;
  source: string;
  createdAt: string; // ISO, UTC
}

async function call(path: string, init: RequestInit = {}) {
  const auth = getAuthHeader();
  if (!auth) throw new Error('WordPress credentials are not configured');
  const res = await fetch(`${WP_URL}/wp-json/janasainyam/v1${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: auth },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 404) throw new PluginMissingError();
  if (!res.ok) throw new Error(`WordPress error ${res.status}`);
  return res.json();
}

export async function listSubscribers(): Promise<Subscriber[]> {
  const data = (await call('/subscribers')) as { subscribers?: Subscriber[] };
  return Array.isArray(data.subscribers) ? data.subscribers : [];
}

export async function deleteSubscriber(id: number): Promise<boolean> {
  const data = (await call(`/subscribers/${id}`, { method: 'DELETE' })) as { deleted?: boolean };
  return Boolean(data.deleted);
}
