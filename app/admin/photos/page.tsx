'use client';

import { useEffect, useRef, useState } from 'react';
import type { Collection, PhotoWithCollection } from '@/lib/types';

export default function PhotosPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [photos, setPhotos]           = useState<PhotoWithCollection[]>([]);
  const [uploading, setUploading]     = useState(false);
  const [selectedCollection, setSelectedCollection] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadAll() {
    const [cRes, pRes] = await Promise.all([
      fetch('/api/admin/collections'),
      fetch('/api/admin/photos'),
    ]);
    setCollections(await cRes.json());
    setPhotos(await pRes.json());
  }

  useEffect(() => { loadAll(); }, []);

  async function uploadFiles() {
    if (!fileRef.current?.files?.length) return;
    setUploading(true);
    for (const file of Array.from(fileRef.current.files)) {
      const fd = new FormData();
      fd.append('file', file);
      if (selectedCollection) fd.append('collection_id', selectedCollection);
      await fetch('/api/admin/photos', { method: 'POST', body: fd });
    }
    if (fileRef.current) fileRef.current.value = '';
    await loadAll();
    setUploading(false);
  }

  async function assignCollection(photoId: string, collectionId: string) {
    await fetch(`/api/admin/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collection_id: collectionId || null }),
    });
    await loadAll();
  }

  async function toggleSlideshow(photoId: string, current: 0 | 1) {
    await fetch(`/api/admin/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ in_slideshow: current === 1 ? 0 : 1 }),
    });
    await loadAll();
  }

  async function deletePhoto(photoId: string) {
    if (!confirm('Delete this photo? This cannot be undone.')) return;
    await fetch(`/api/admin/photos/${photoId}`, { method: 'DELETE' });
    await loadAll();
  }

  const selectStyle = {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--glass-border)',
    color: 'var(--white)',
    padding: '0.4rem 0.6rem',
    fontSize: '0.78rem',
    fontFamily: 'var(--font-display)',
    cursor: 'pointer',
  };

  return (
    <div>
      <h1 style={{ fontWeight: 200, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '2rem', fontSize: '1.5rem' }}>
        Photos
      </h1>

      {/* Upload */}
      <section style={{ marginBottom: '3rem', padding: '1.5rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', maxWidth: '600px' }}>
        <p style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '1rem' }}>Upload Photos</p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input ref={fileRef} type="file" accept="image/*" multiple style={{ color: 'var(--white-dim)', fontSize: '0.85rem' }} />
          <select style={selectStyle} value={selectedCollection} onChange={(e) => setSelectedCollection(e.target.value)}>
            <option value="">No collection</option>
            {collections.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button
            onClick={uploadFiles}
            disabled={uploading}
            style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', letterSpacing: '0.2em', textTransform: 'uppercase', padding: '0.6rem 1.2rem', background: 'var(--white)', color: 'var(--black)', border: 'none', cursor: 'pointer' }}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </section>

      {/* Photo grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
        {photos.map((photo) => (
          <div key={photo.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', overflow: 'hidden' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/photo/${photo.r2_key}`} alt="" style={{ width: '100%', height: '160px', objectFit: 'cover', display: 'block' }} />
            <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <select
                style={{ ...selectStyle, width: '100%' }}
                value={photo.collection_id ?? ''}
                onChange={(e) => assignCollection(photo.id, e.target.value)}
              >
                <option value="">Unassigned</option>
                {collections.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '0.68rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--white-dim)', cursor: 'pointer', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={photo.in_slideshow === 1}
                    onChange={() => toggleSlideshow(photo.id, photo.in_slideshow)}
                  />
                  Slideshow
                </label>
                <button
                  onClick={() => deletePhoto(photo.id)}
                  style={{ fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#d4826a', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
