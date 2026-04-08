import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { Collection, Photo, PhotoWithCollection } from './types';

async function getDB() {
  const { env } = await getCloudflareContext();
  return env.DB as D1Database;
}

export async function getCollections(): Promise<Collection[]> {
  const db = await getDB();
  const { results } = await db
    .prepare('SELECT * FROM collections ORDER BY sort_order ASC')
    .all<Collection>();
  return results;
}

export async function getPhotosByCollection(
  collectionId: string
): Promise<Photo[]> {
  const db = await getDB();
  const { results } = await db
    .prepare(
      'SELECT * FROM photos WHERE collection_id = ? ORDER BY sort_order ASC'
    )
    .bind(collectionId)
    .all<Photo>();
  return results;
}

export async function getAllPhotosWithCollections(): Promise<PhotoWithCollection[]> {
  const db = await getDB();
  const { results } = await db
    .prepare(`
      SELECT p.*, c.label as collection_label
      FROM photos p
      LEFT JOIN collections c ON p.collection_id = c.id
      ORDER BY c.sort_order ASC, p.sort_order ASC
    `)
    .all<PhotoWithCollection>();
  return results;
}

export async function getSlideshowPhotos(): Promise<Photo[]> {
  const db = await getDB();
  const { results } = await db
    .prepare('SELECT * FROM photos WHERE in_slideshow = 1 ORDER BY RANDOM()')
    .all<Photo>();
  return results;
}

export async function createCollection(
  id: string,
  label: string,
  sortOrder: number
): Promise<void> {
  const db = await getDB();
  await db
    .prepare(
      'INSERT INTO collections (id, label, sort_order) VALUES (?, ?, ?)'
    )
    .bind(id, label, sortOrder)
    .run();
}

export async function updateCollection(
  id: string,
  label: string
): Promise<void> {
  const db = await getDB();
  await db
    .prepare('UPDATE collections SET label = ? WHERE id = ?')
    .bind(label, id)
    .run();
}

export async function deleteCollection(id: string): Promise<void> {
  const db = await getDB();
  await db
    .prepare('DELETE FROM collections WHERE id = ?')
    .bind(id)
    .run();
}

export async function createPhoto(
  id: string,
  r2Key: string,
  collectionId: string | null,
  altText: string | null,
  sortOrder: number
): Promise<void> {
  const db = await getDB();
  await db
    .prepare(
      'INSERT INTO photos (id, r2_key, collection_id, alt_text, sort_order) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(id, r2Key, collectionId, altText, sortOrder)
    .run();
}

export async function updatePhoto(
  id: string,
  fields: Partial<Pick<Photo, 'collection_id' | 'in_slideshow' | 'alt_text' | 'sort_order'>>
): Promise<void> {
  const db = await getDB();
  const sets = Object.keys(fields)
    .map((k) => `${k} = ?`)
    .join(', ');
  const values = [...Object.values(fields), id];
  await db
    .prepare(`UPDATE photos SET ${sets} WHERE id = ?`)
    .bind(...values)
    .run();
}

export async function deletePhoto(id: string): Promise<string | null> {
  const db = await getDB();
  const photo = await db
    .prepare('SELECT r2_key FROM photos WHERE id = ?')
    .bind(id)
    .first<{ r2_key: string }>();
  if (!photo) return null;
  await db.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
  return photo.r2_key;
}
