'use client';

import { useState, useEffect, useCallback } from 'react';
import type { PhotoWithCollection } from '@/lib/types';
import type { Collection } from '@/lib/types';

type Props = {
  collections: Collection[];
  photos: PhotoWithCollection[];
};

export default function GalleryClient({ collections, photos }: Props) {
  const [activeCollection, setActiveCollection] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered = activeCollection === 'all'
    ? photos
    : photos.filter((p) => p.collection_id === activeCollection);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    document.body.style.overflow = '';
  }, []);

  const prev = useCallback(() => {
    setLightboxIndex((i) => i === null ? null : (i - 1 + filtered.length) % filtered.length);
  }, [filtered.length]);

  const next = useCallback(() => {
    setLightboxIndex((i) => i === null ? null : (i + 1) % filtered.length);
  }, [filtered.length]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape')     closeLightbox();
      if (e.key === 'ArrowLeft')  prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [lightboxIndex, closeLightbox, prev, next]);

  // Touch swipe
  let touchStartX = 0;
  const onTouchStart = (e: React.TouchEvent) => { touchStartX = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const delta = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 50) delta > 0 ? next() : prev();
  };

  const currentPhoto = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <>
      <div className="gallery-header">
        <div className="collection-tabs" role="tablist" aria-label="Photo collections">
          <button
            className={`tab-btn${activeCollection === 'all' ? ' active' : ''}`}
            data-collection="all"
            role="tab"
            aria-selected={activeCollection === 'all'}
            onClick={() => setActiveCollection('all')}
          >
            All
          </button>
          {collections.map((col) => (
            <button
              key={col.id}
              className={`tab-btn${activeCollection === col.id ? ' active' : ''}`}
              data-collection={col.id}
              role="tab"
              aria-selected={activeCollection === col.id}
              onClick={() => setActiveCollection(col.id)}
            >
              {col.label}
            </button>
          ))}
        </div>
      </div>

      <main>
        <div className="gallery-grid" id="gallery-grid" role="list" aria-label="Photo gallery">
          {filtered.length === 0 && (
            <p className="gallery-empty">No photos in this collection yet.</p>
          )}
          {filtered.map((photo, i) => (
            <button
              key={photo.id}
              className="gallery-item"
              data-collection={photo.collection_id ?? ''}
              aria-label={photo.alt_text ?? `${photo.collection_label ?? 'Photography'} by James Plant`}
              role="listitem"
              onClick={() => openLightbox(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/photo/${photo.r2_key}`}
                alt={photo.alt_text ?? `${photo.collection_label ?? 'Photography'} by James Plant`}
                loading={i < 6 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </button>
          ))}
        </div>
      </main>

      {/* Lightbox */}
      <div
        className={`lightbox${currentPhoto ? ' open' : ''}`}
        id="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label="Photo viewer"
        onClick={(e) => { if (e.target === e.currentTarget) closeLightbox(); }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <button className="lightbox-close" onClick={closeLightbox} aria-label="Close photo viewer">
          Close
        </button>
        <button className="lightbox-arrow prev" onClick={prev} aria-label="Previous photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <div className="lightbox-img-wrap">
          {currentPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/photo/${currentPhoto.r2_key}`}
              alt={currentPhoto.alt_text ?? 'Photography by James Plant'}
            />
          )}
        </div>
        <button className="lightbox-arrow next" onClick={next} aria-label="Next photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
        <div className="lightbox-counter" aria-live="polite">
          {lightboxIndex !== null ? `${lightboxIndex + 1} / ${filtered.length}` : ''}
        </div>
      </div>
    </>
  );
}
