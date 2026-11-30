import { NextResponse } from 'next/server';
import { uploadImage } from '@/lib/articles';
import { errorResponse } from '../articles/_shared';

const MAX_BYTES = 15 * 1024 * 1024;

/** Image upload for article photos (featured image and inline images). */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Image is too large (max 15MB)' }, { status: 400 });
  try {
    return NextResponse.json({ media: await uploadImage(file) }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
