import assert from "node:assert/strict";
import { test } from "node:test";
import { servePublicFile } from "../src/public-files.ts";

function storage(contents: Record<string, string>) {
  const reads: string[] = [];
  return {
    reads,
    get: async (key: string) => {
      reads.push(key);
      const body = contents[key];
      return body === undefined ? null : new Response(body).body;
    },
  };
}

test("serves the list to other sites and lets it go stale after a minute", async () => {
  const response = await servePublicFile("/photos.json", storage({ "photos.json": '{"photos":[]}' }));
  assert.equal(response?.status, 200);
  assert.equal(response.headers.get("Content-Type"), "application/json");
  assert.equal(response.headers.get("Cache-Control"), "public, max-age=60");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(await response.json(), { photos: [] });
});

test("serves a photo that browsers keep for a year", async () => {
  const response = await servePublicFile("/photos/a/v1/640.jpg", storage({ "photos/a/v1/640.jpg": "jpeg" }));
  assert.equal(response?.status, 200);
  assert.equal(response.headers.get("Content-Type"), "image/jpeg");
  assert.equal(response.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(await response.text(), "jpeg");
});

test("a missing photo is a 404 that is never cached", async () => {
  const response = await servePublicFile("/photos/a/v1/640.jpg", storage({}));
  assert.equal(response?.status, 404);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("leaves every other path alone without reading storage", async () => {
  const files = storage({});
  for (const path of ["/", "/sync", "/session", "/photos", "/photos/a/v1/640.png", "/photos/../photos.json"]) {
    assert.equal(await servePublicFile(path, files), null, path);
  }
  assert.deepEqual(files.reads, []);
});
