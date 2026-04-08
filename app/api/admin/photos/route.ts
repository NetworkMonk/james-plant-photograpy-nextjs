import { NextRequest, NextResponse } from 'next/server';
import { getAllPhotosWithCollections, createPhoto } from '@/lib/db';
import { uploadPhoto } from '@/lib/r2';
import { randomUUID } from 'crypto';

export const runtime = 'edge';

export async function GET() {
  const photos = await getAllPhotosWithCollections();
  return NextResponse.json(photos);
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file         = formData.get('file') as File | null;
  const collectionId = formData.get('collection_id') as string | null;
  const altText      = formData.get('alt_text') as string | null;

  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

  const ext   = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const id    = randomUUID();
  const r2Key = `${collectionId ?? 'unassigned'}/${id}.${ext}`;

  const buffer = await file.arrayBuffer();
  await uploadPhoto(r2Key, buffer, file.type || 'image/jpeg');
  await createPhoto(id, r2Key, collectionId || null, altText || null, 0);

  return NextResponse.json({ id, r2_key: r2Key }, { status: 201 });
}
