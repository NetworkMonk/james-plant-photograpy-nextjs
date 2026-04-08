import { NextRequest, NextResponse } from 'next/server';
import { getCollections, createCollection } from '@/lib/db';

export const runtime = 'edge';

export async function GET() {
  const collections = await getCollections();
  return NextResponse.json(collections);
}

export async function POST(req: NextRequest) {
  const { id, label, sort_order } = await req.json() as { id: string; label: string; sort_order?: number };
  if (!id || !label) return NextResponse.json({ error: 'id and label required' }, { status: 400 });
  await createCollection(id, label, sort_order ?? 0);
  return NextResponse.json({ ok: true }, { status: 201 });
}
