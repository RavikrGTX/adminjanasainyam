import { NextResponse } from 'next/server';
import { deleteSubscriber } from '@/lib/subscribers';

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  try {
    return NextResponse.json({ deleted: await deleteSubscriber(id) });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Delete failed' }, { status: 502 });
  }
}
