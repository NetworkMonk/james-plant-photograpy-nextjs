import { getCloudflareContext } from '@opennextjs/cloudflare';

async function getBucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext();
  return env.PHOTOS as R2Bucket;
}

export async function uploadPhoto(
  key: string,
  body: ArrayBuffer,
  contentType: string
): Promise<void> {
  const bucket = await getBucket();
  await bucket.put(key, body, {
    httpMetadata: { contentType },
  });
}

export async function getPhoto(
  key: string
): Promise<R2ObjectBody | null> {
  const bucket = await getBucket();
  return bucket.get(key);
}

export async function deletePhotoFromR2(key: string): Promise<void> {
  const bucket = await getBucket();
  await bucket.delete(key);
}
