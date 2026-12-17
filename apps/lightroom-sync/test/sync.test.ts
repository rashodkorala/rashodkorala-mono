import assert from "node:assert/strict";
import { test } from "node:test";
import { LightroomError, type LightroomAsset, type LightroomClient } from "../src/lightroom.ts";
import { LIST_PATH, createPhotoStore } from "../src/store.ts";
import { MAX_PHOTOS_PER_PASS, syncPass, type PublishedPhoto } from "../src/sync.ts";
import type { Watermark } from "../src/watermark.ts";
import { jpeg } from "./fixtures.ts";

const HOUR_MS = 60 * 60 * 1000;

function asset(id: string, version = "v1", dc: Record<string, unknown> = {}): LightroomAsset {
  return { id, updated: version, payload: { xmp: { dc } } };
}

/** A Lightroom album and the site's storage in memory, with the real store between them. */
function setUp(initial: LightroomAsset[]) {
  const world = {
    album: initial,
    now: 0,
    files: new Map<string, string | Uint8Array>(),
    downloads: [] as string[],
    brokenRenditions: new Map<string, Error>(),
    albumError: null as Error | null,
    storageError: null as Error | null,
    watermarked: [] as string[],
    notes: new Map<string, unknown>(),
  };
  const lightroom: LightroomClient = {
    getCatalogId: async () => "catalog",
    findAlbumId: async () => "album",
    listAlbumPhotos: async () => {
      if (world.albumError) throw world.albumError;
      return world.album;
    },
    getRendition: async (_catalog, id, size) => {
      const error = world.brokenRenditions.get(`${id}/${size}`);
      if (error) throw error;
      world.downloads.push(`${id}/${size}`);
      return new Response(jpeg(size, size / 2));
    },
  };
  const watermark: Watermark = async (bytes, size) => {
    world.watermarked.push(`${size.width}x${size.height}`);
    return bytes;
  };
  const store = createPhotoStore(
    {
      put: async (path: string, body: string | Uint8Array) => {
        if (world.storageError) throw world.storageError;
        world.files.set(path, body);
      },
      delete: async (path: string) => void world.files.delete(path),
    } as unknown as Parameters<typeof createPhotoStore>[0],
    {
      get: async (key: string) => structuredClone(world.notes.get(key)),
      put: async (key: string, value: unknown) => void world.notes.set(key, structuredClone(value)),
    } as unknown as Parameters<typeof createPhotoStore>[1],
    () => world.now,
  );
  return {
    world,
    sync: (skip: string[] = []) => syncPass(lightroom, store, watermark, "Website", new Set(skip)),
    list: (): PublishedPhoto[] => JSON.parse(String(world.files.get(LIST_PATH) ?? '{"photos":[]}')).photos,
    images: () => [...world.files.keys()].filter((path) => path !== LIST_PATH),
  };
}

test("publishes each album photo with its text and three files", async () => {
  const { sync, list, images } = setUp([asset("a", "2026-09-22T03:29:38.3Z", { title: "Temple", subject: ["travel"] })]);
  assert.deepEqual(await sync(), { added: ["a"], updated: [], removed: [], failed: [], remaining: 0, deletedFiles: 0 });
  assert.deepEqual(list(), [
    {
      id: "a",
      version: "f2-2026-09-22T03:29:38.3Z",
      title: "Temple",
      caption: null,
      categories: ["travel"],
      files: [
        { path: "photos/a/f220260922T0329383Z/640.jpg", width: 640, height: 320 },
        { path: "photos/a/f220260922T0329383Z/1280.jpg", width: 1280, height: 640 },
        { path: "photos/a/f220260922T0329383Z/2048.jpg", width: 2048, height: 1024 },
      ],
    },
  ]);
  assert.equal(images().length, 3);
});

test("every file is watermarked and published without its camera data", async () => {
  const { world, sync, images } = setUp([asset("a")]);
  await sync();
  assert.deepEqual(world.watermarked, ["640x320", "1280x640", "2048x1024"]);
  for (const path of images()) {
    assert.equal(new TextDecoder("latin1").decode(world.files.get(path) as Uint8Array).includes("GPS"), false);
  }
});

test("a second sync of the same album downloads and changes nothing", async () => {
  const { world, sync } = setUp([asset("a"), asset("b")]);
  await sync();
  world.downloads = [];
  const listBefore = world.files.get(LIST_PATH);
  assert.deepEqual(await sync(), { added: [], updated: [], removed: [], failed: [], remaining: 0, deletedFiles: 0 });
  assert.deepEqual(world.downloads, []);
  assert.equal(world.files.get(LIST_PATH), listBefore);
});

test("a re-edited photo gets new file names, and its old files stay for a day", async () => {
  const { world, sync, list, images } = setUp([asset("a", "v1")]);
  await sync();
  world.album = [asset("a", "v2")];
  assert.deepEqual((await sync()).updated, ["a"]);
  assert.equal(list()[0]?.files[0]?.path, "photos/a/f2v2/640.jpg");
  assert.equal(images().length, 6);

  world.now += 23 * HOUR_MS;
  await sync();
  assert.equal(images().length, 6);

  world.now += HOUR_MS;
  await sync();
  assert.deepEqual(images().sort(), ["photos/a/f2v2/1280.jpg", "photos/a/f2v2/2048.jpg", "photos/a/f2v2/640.jpg"]);
});

test("a photo removed from the album leaves the list, and all its files go at once", async () => {
  const { world, sync, list, images } = setUp([asset("a", "v1"), asset("b")]);
  await sync();
  world.album = [asset("a", "v2"), asset("b")];
  await sync();
  assert.equal(images().length, 9);

  world.album = [asset("b")];
  const result = await sync();
  assert.deepEqual(result.removed, ["a"]);
  assert.equal(result.deletedFiles, 6);
  assert.deepEqual(list().map((photo) => photo.id), ["b"]);
  assert.equal(images().length, 3);
});

test("a photo put back is published again and keeps its files", async () => {
  const { world, sync, list, images } = setUp([asset("a"), asset("b")]);
  await sync();
  world.album = [asset("b")];
  await sync();
  world.album = [asset("a"), asset("b")];
  await sync();
  world.now += 48 * HOUR_MS;
  await sync();
  assert.equal(list().length, 2);
  assert.equal(images().length, 6);
});

test("new text is published without downloading the photo again", async () => {
  const { world, sync, list } = setUp([asset("a", "v1")]);
  await sync();
  world.downloads = [];
  world.album = [asset("a", "v1", { title: "Temple" })];
  assert.deepEqual((await sync()).updated, ["a"]);
  assert.equal(list()[0]?.title, "Temple");
  assert.deepEqual(world.downloads, []);
});

test("a failed album read changes nothing", async () => {
  const { world, sync, list } = setUp([asset("a")]);
  await sync();
  world.albumError = new LightroomError(500, "/v2/albums");
  await assert.rejects(sync(), /500/);
  assert.equal(list().length, 1);
});

test("an empty album never removes photos", async () => {
  const { world, sync, list } = setUp([asset("a")]);
  await sync();
  world.album = [];
  await assert.rejects(sync(), /album is empty/);
  assert.equal(list().length, 1);
});

test("an unreadable list stops the sync instead of looking like an empty site", async () => {
  const { world, sync } = setUp([asset("a")]);
  world.notes.set("publishedList", { photos: [{ id: 1 }] });
  await assert.rejects(sync());
  assert.deepEqual(world.downloads, []);
});

test("a photo missing one file is not listed, and the others still are", async () => {
  const { world, sync, list } = setUp([asset("a"), asset("b")]);
  world.brokenRenditions.set("a/2048", new LightroomError(404, "/renditions/2048"));
  const result = await sync();
  assert.deepEqual(result.failed, ["a"]);
  assert.deepEqual(list().map((photo) => photo.id), ["b"]);

  world.brokenRenditions.clear();
  assert.deepEqual((await sync()).added, ["a"]);
});

test("a list the site could not store is published by the next sync", async () => {
  const { world, sync, list } = setUp([asset("a", "v1")]);
  await sync();
  world.album = [asset("a", "v1", { title: "Temple" })];
  world.storageError = new Error("KV put() limit exceeded for the day");
  await assert.rejects(sync(), /limit exceeded/);
  assert.equal(list()[0]?.title, null);

  world.storageError = null;
  assert.deepEqual((await sync()).updated, ["a"]);
  assert.equal(list()[0]?.title, "Temple");
});

test("a failed re-edit keeps the previous version published", async () => {
  const { world, sync, list } = setUp([asset("a", "v1")]);
  await sync();
  world.album = [asset("a", "v2")];
  world.brokenRenditions.set("a/640", new LightroomError(500, "/renditions/640"));
  assert.deepEqual(await sync(), { added: [], updated: [], removed: [], failed: ["a"], remaining: 0, deletedFiles: 0 });
  assert.equal(list()[0]?.version, "f2-v1");
  assert.equal(list()[0]?.files[0]?.path, "photos/a/f2v1/640.jpg");
});

test("files of a photo that never got listed are deleted in the same pass", async () => {
  const { world, sync, images } = setUp([asset("a"), asset("b")]);
  world.brokenRenditions.set("a/2048", new LightroomError(404, "/renditions/2048"));
  await sync();
  assert.equal(images().length, 3);
  assert.equal(world.files.has("photos/b/f2v1/640.jpg"), true);
});

test("losing access to Adobe stops the sync instead of failing photo by photo", async () => {
  const { world, sync } = setUp([asset("a"), asset("b")]);
  world.brokenRenditions.set("a/640", new LightroomError(403, "/renditions/640"));
  await assert.rejects(sync(), LightroomError);
});

test("a large album is copied over several passes, and failed photos do not repeat", async () => {
  const total = MAX_PHOTOS_PER_PASS + 3;
  const { world, sync, list } = setUp(Array.from({ length: total }, (_, index) => asset(`p${index}`)));
  world.brokenRenditions.set("p0/640", new LightroomError(500, "/renditions/640"));
  const first = await sync();
  assert.equal(first.remaining, 3);
  assert.equal(list().length, MAX_PHOTOS_PER_PASS - 1);
  const second = await sync(first.failed);
  assert.deepEqual(second, { added: ["p6", "p7", "p8"], updated: [], removed: [], failed: [], remaining: 0, deletedFiles: 0 });
  assert.equal(list().length, total - 1);
});
