import { NextRequest, NextResponse } from 'next/server';
import { updateCollection, deleteCollection } from '@/lib/db';

export const runtime = 'edge';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { label } = await req.json() as { label: string };
  await updateCollection(id, label);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteCollection(id);
  return NextResponse.json({ ok: true });
}
