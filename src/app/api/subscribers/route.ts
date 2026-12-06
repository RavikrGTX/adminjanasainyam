import { NextResponse } from 'next/server';
import { listSubscribers } from '@/lib/subscribers';
import { PluginMissingError } from '@/lib/editorSettings';

export async function GET() {
  try {
    return NextResponse.json({ subscribers: await listSubscribers() });
  } catch (err) {
    if (err instanceof PluginMissingError) {
      return NextResponse.json({ error: err.message, pluginMissing: true }, { status: 503 });
    }
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Request failed' }, { status: 502 });
  }
}
