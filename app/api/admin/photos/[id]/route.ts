import { NextRequest, NextResponse } from 'next/server';
import { updatePhoto, deletePhoto } from '@/lib/db';
import { deletePhotoFromR2 } from '@/lib/r2';

export const runtime = 'edge';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json() as Record<string, unknown>;
  const allowed = ['collection_id', 'in_slideshow', 'alt_text', 'sort_order'] as const;
  const fields = Object.fromEntries(
    Object.entries(body).filter(([k]) => allowed.includes(k as typeof allowed[number]))
  ) as Parameters<typeof updatePhoto>[1];
  await updatePhoto(id, fields);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r2Key = await deletePhoto(id);
  if (r2Key) await deletePhotoFromR2(r2Key);
  return NextResponse.json({ ok: true });
}
