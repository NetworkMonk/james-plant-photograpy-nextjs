import { NextResponse } from 'next/server';
import { getSlideshowPhotos } from '@/lib/db';

export const runtime = 'edge';

export async function GET() {
  try {
    const photos = await getSlideshowPhotos();
    const keys = photos.map((p) => p.r2_key);
    return NextResponse.json({ keys });
  } catch {
    return NextResponse.json({ keys: [] });
  }
}
