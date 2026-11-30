import { NextResponse } from 'next/server';
import { createCategory, listCategories } from '@/lib/articles';
import { errorResponse } from '../articles/_shared';

export async function GET() {
  try {
    return NextResponse.json({ categories: await listCategories() });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 80) return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
  try {
    return NextResponse.json({ category: await createCategory(name) }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
