import { filePaths, photoListSchema, type PhotoStore } from "./sync.ts";

export const LIST_PATH = "photos.json";
const PUBLISHED_KEY = "publishedList";
const TRACKED_KEY = "filesToCleanUp";
/** A run may make 1,000 storage calls. The rest are deleted on the next run. */
const MAX_DELETES_PER_PASS = 500;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The site reads the photos and their list from KV, which can return a list up to a minute old.
 * The sync compares the album with its own exact copy of the list in the Durable Object instead,
 * because working from an old list would drop photos that were just published.
 */
export function createPhotoStore(
  files: Pick<KVNamespace, "put" | "delete">,
  storage: Pick<DurableObjectStorage, "get" | "put">,
  now: () => number = Date.now,
): PhotoStore {
  const readTracked = async () => (await storage.get<Record<string, number>>(TRACKED_KEY)) ?? {};

  return {
    async readList() {
      const list = await storage.get(PUBLISHED_KEY);
      return list === undefined ? [] : photoListSchema.parse(list).photos;
    },

    async writeList(photos) {
      // The site's copy goes first: if it fails, the sync's copy still differs and the next run retries.
      await files.put(LIST_PATH, JSON.stringify({ photos }));
      await storage.put(PUBLISHED_KEY, { photos });
    },

    async writeFile(path, bytes) {
      await files.put(path, bytes);
    },

    async trackForCleanup(paths) {
      if (paths.length === 0) return;
      const tracked = await readTracked();
      for (const path of paths) tracked[path] = now();
      await storage.put(TRACKED_KEY, tracked);
    },

    async deleteUnlistedFiles(listed) {
      const tracked = await readTracked();
      // Visitors may still have the previous list open, so its files stay for a day.
      const due = Object.keys(tracked)
        .filter((path) => now() - (tracked[path] ?? 0) >= DAY_MS)
        .slice(0, MAX_DELETES_PER_PASS);
      if (due.length === 0) return;
      const inUse = new Set(filePaths(listed));
      await Promise.all(due.filter((path) => !inUse.has(path)).map((path) => files.delete(path)));
      for (const path of due) delete tracked[path];
      await storage.put(TRACKED_KEY, tracked);
    },
  };
}
