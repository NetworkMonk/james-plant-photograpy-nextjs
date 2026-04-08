import type { Metadata } from 'next';
import { getCollections, getAllPhotosWithCollections } from '@/lib/db';
import GalleryClient from '@/components/GalleryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gallery — James Plant Photography',
  description: 'Browse portraits, maternity, family, newborn and fashion photography by James Plant, London and Essex.',
};

export default async function GalleryPage() {
  const [collections, photos] = await Promise.all([
    getCollections(),
    getAllPhotosWithCollections(),
  ]);

  return (
    <div className="gallery-page">
      <GalleryClient collections={collections} photos={photos} />
    </div>
  );
}
