import { z } from "zod";
import { readJpegSize, stripMetadata } from "./jpeg.ts";
import { LightroomError, RENDITION_SIZES, type LightroomClient } from "./lightroom.ts";
import { CATEGORIES, toPhoto, type Photo } from "./photo.ts";
import type { Watermark } from "./watermark.ts";

/**
 * Cloudflare's free plan allows 50 outside requests per run. A photo takes six, because drawing the
 * name on each of its three files counts as one too, although local dev does not enforce that. The
 * rest are left for reading the album, renewing the sign-in and retries.
 */
export const MAX_PHOTOS_PER_PASS = 6;

const publishedPhotoSchema = z.object({
  id: z.string(),
  version: z.string(),
  title: z.string().nullable(),
  caption: z.string().nullable(),
  categories: z.array(z.enum(CATEGORIES)),
  /** Smallest first. */
  files: z.array(z.object({ path: z.string(), width: z.number(), height: z.number() })).min(1),
});
export const photoListSchema = z.object({ photos: z.array(publishedPhotoSchema) });

export type PublishedPhoto = z.infer<typeof publishedPhotoSchema>;

export interface PhotoStore {
  /** Empty only when nothing was ever published. A failed read throws. */
  readList(): Promise<PublishedPhoto[]>;
  writeList(photos: PublishedPhoto[]): Promise<void>;
  writeFile(path: string, bytes: Uint8Array): Promise<void>;
  /** Remembers files to delete, unless the published list uses them by then. */
  trackForCleanup(paths: string[]): Promise<void>;
  /**
   * Deletes a photo's files at once when it is no longer listed, and a listed photo's older files
   * after a day. Returns how many were deleted.
   */
  deleteUnlistedFiles(listed: PublishedPhoto[]): Promise<number>;
}

export interface PassResult {
  added: string[];
  updated: string[];
  removed: string[];
  /** Photos that could not be copied. Their previous version, if any, stays published. */
  failed: string[];
  /** Photos still waiting because this pass reached its limit. */
  remaining: number;
  /** Files deleted from storage, which caches may still hold. */
  deletedFiles: number;
}

/** True when trying again cannot help until someone fixes the Adobe sign-in or its permissions. */
export function isAccessLost(error: unknown): boolean {
  return error instanceof LightroomError && (error.status === 401 || error.status === 403);
}

/**
 * Makes the published list match the album, copying at most MAX_PHOTOS_PER_PASS photos.
 * @param skip Photos that already failed in this run, so one broken photo cannot keep it going forever.
 */
export async function syncPass(
  lightroom: LightroomClient,
  store: PhotoStore,
  watermark: Watermark,
  albumName: string,
  skip: ReadonlySet<string> = new Set(),
): Promise<PassResult> {
  const before = await store.readList();
  const catalogId = await lightroom.getCatalogId();
  const albumId = await lightroom.findAlbumId(catalogId, albumName);
  const album = (await lightroom.listAlbumPhotos(catalogId, albumId)).map(toPhoto);
  if (album.length === 0 && before.length > 0) {
    throw new Error(`The ${albumName} album is empty, so nothing was changed. Add a photo to it, then sync again.`);
  }

  const publishedById = new Map(before.map((photo) => [photo.id, photo]));
  const needsFiles = album.filter((photo) => publishedById.get(photo.id)?.version !== photo.version);
  const pending = needsFiles.filter((photo) => !skip.has(photo.id));
  const copied = new Map<string, PublishedPhoto>();
  const failed: string[] = [];
  for (const photo of pending.slice(0, MAX_PHOTOS_PER_PASS)) {
    try {
      copied.set(photo.id, await copyPhoto(lightroom, store, watermark, catalogId, photo));
    } catch (error) {
      if (isAccessLost(error)) throw error;
      console.error(`Could not copy photo ${photo.id}:`, error);
      failed.push(photo.id);
    }
  }

  const after = album.flatMap((photo): PublishedPhoto[] => {
    const fresh = copied.get(photo.id);
    if (fresh) return [fresh];
    const current = publishedById.get(photo.id);
    if (!current) return [];
    // A photo waiting for its new files keeps its old ones, but its text is already up to date.
    return [{ ...photo, version: current.version, files: current.files }];
  });

  const albumIds = new Set(album.map((photo) => photo.id));
  const removed = before.filter((photo) => !albumIds.has(photo.id)).map((photo) => photo.id);
  if (JSON.stringify(after) !== JSON.stringify(before)) {
    const kept = new Set(filePaths(after));
    // Tracked before the list changes: if the run dies in between, the files are still cleaned up.
    await store.trackForCleanup(filePaths(before).filter((path) => !kept.has(path)));
    await store.writeList(after);
  }
  const deletedFiles = await store.deleteUnlistedFiles(after);

  return {
    added: after.filter((photo) => !publishedById.has(photo.id)).map((photo) => photo.id),
    updated: after.filter((photo) => isChanged(photo, publishedById.get(photo.id))).map((photo) => photo.id),
    removed,
    failed,
    remaining: Math.max(0, pending.length - MAX_PHOTOS_PER_PASS),
    deletedFiles,
  };
}

async function copyPhoto(
  lightroom: LightroomClient,
  store: PhotoStore,
  watermark: Watermark,
  catalogId: string,
  photo: Photo,
): Promise<PublishedPhoto> {
  // The version is in the path, so no cache can serve an old edit under the new address.
  const folder = `photos/${photo.id}/${photo.version.replace(/[^0-9A-Za-z]/g, "")}`;
  const targets = RENDITION_SIZES.map((size) => ({ size, path: `${folder}/${size}.jpg` }));
  await store.trackForCleanup(targets.map(({ path }) => path));
  const files = await Promise.all(
    targets.map(async ({ size, path }) => {
      const response = await lightroom.getRendition(catalogId, photo.id, size);
      const original = new Uint8Array(await response.arrayBuffer());
      const bytes = stripMetadata(await watermark(original, readJpegSize(original)));
      const dimensions = readJpegSize(bytes);
      await store.writeFile(path, bytes);
      return { path, ...dimensions };
    }),
  );
  return { ...photo, files };
}

export function filePaths(photos: PublishedPhoto[]): string[] {
  return photos.flatMap((photo) => photo.files.map((file) => file.path));
}

function isChanged(photo: PublishedPhoto, previous: PublishedPhoto | undefined): boolean {
  return previous !== undefined && JSON.stringify(photo) !== JSON.stringify(previous);
}
