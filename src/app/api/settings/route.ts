import { NextResponse } from 'next/server';
import { refreshPublicSite } from '@/lib/articles';
import { getEditorSettings, saveEditorSettings, PluginMissingError, type EditorSettings } from '@/lib/editorSettings';

function failure(err: unknown) {
  if (err instanceof PluginMissingError) {
    return NextResponse.json({ error: err.message, pluginMissing: true }, { status: 503 });
  }
  return NextResponse.json({ error: err instanceof Error ? err.message : 'Request failed' }, { status: 502 });
}

export async function GET() {
  try {
    return NextResponse.json({ settings: await getEditorSettings() });
  } catch (err) {
    return failure(err);
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Partial<EditorSettings> | null;
  if (!body || typeof body.editor_name !== 'string' || !body.editor_name.trim()) {
    return NextResponse.json({ error: 'Editor name is required' }, { status: 400 });
  }
  try {
    const settings = await saveEditorSettings({
      editor_name: body.editor_name,
      editor_title: String(body.editor_title ?? ''),
      editor_photo: String(body.editor_photo ?? ''),
      editor_message: String(body.editor_message ?? ''),
    });
    await refreshPublicSite(['settings']);
    return NextResponse.json({ settings });
  } catch (err) {
    return failure(err);
  }
}
