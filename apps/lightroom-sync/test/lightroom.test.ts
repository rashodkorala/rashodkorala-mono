import assert from "node:assert/strict";
import { test } from "node:test";
import { createLightroomClient } from "../src/lightroom.ts";

/** Answers each path with the next response queued for it, and records what was asked. */
function fakeAdobe(answers: Record<string, Response[]>) {
  const asked: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(String(input));
    asked.push(url.pathname + url.search);
    const response = answers[url.pathname + url.search]?.shift();
    if (!response) throw new Error(`Unexpected request: ${url}`);
    return response;
  };
  return { asked, client: createLightroomClient("client", "token", fetcher) };
}

const guarded = (body: unknown) => new Response(`while (1) {}\n${JSON.stringify(body)}`);
const album = (id: string, name: string, subtype = "collection") => ({ id, subtype, payload: { name } });
const asset = (id: string) => ({ asset: { id, updated: "2026-12-01T00:00:00Z", payload: {} } });

const ALBUMS = "/v2/catalogs/c/albums?limit=500";
const ASSETS = "/v2/catalogs/c/albums/w/assets?embed=asset&subtype=image&order_after=-&limit=500";

test("strips Adobe's while(1) guard", async () => {
  const { client } = fakeAdobe({ "/v2/catalog": [guarded({ id: "c" })] });
  assert.equal(await client.getCatalogId(), "c");
});

test("finds the album by name and ignores a folder with the same name", async () => {
  const { client } = fakeAdobe({
    [ALBUMS]: [guarded({ resources: [album("f", "Website", "collection_set"), album("w", "website ")] })],
  });
  assert.equal(await client.findAlbumId("c", "Website"), "w");
});

test("refuses to guess between two albums with the same name, or when there is none", async () => {
  const { client } = fakeAdobe({
    [ALBUMS]: [guarded({ resources: [album("a", "Website"), album("b", "Website")] }), guarded({ resources: [] })],
  });
  await assert.rejects(client.findAlbumId("c", "Website"), /2 Lightroom albums/);
  await assert.rejects(client.findAlbumId("c", "Website"), /No Lightroom album/);
});

test("reads every page of the album", async () => {
  const { client } = fakeAdobe({
    [ASSETS]: [
      guarded({
        base: "https://lr.adobe.io/v2/catalogs/c/",
        resources: [asset("1")],
        links: { next: { href: "albums/w/assets?after=1" } },
      }),
    ],
    "/v2/catalogs/c/albums/w/assets?after=1": [guarded({ resources: [asset("2")] })],
  });
  assert.deepEqual((await client.listAlbumPhotos("c", "w")).map((photo) => photo.id), ["1", "2"]);
});

test("fails instead of returning part of an album when a later page fails", async () => {
  const { client } = fakeAdobe({
    [ASSETS]: [guarded({ resources: [asset("1")], links: { next: { href: "/v2/next" } } })],
    "/v2/next": [new Response(null, { status: 500 })],
  });
  await assert.rejects(client.listAlbumPhotos("c", "w"), /500/);
});

test("never follows a paging link to another host", async () => {
  const { client, asked } = fakeAdobe({
    [ASSETS]: [guarded({ resources: [], links: { next: { href: "https://example.com/steal" } } })],
  });
  await assert.rejects(client.listAlbumPhotos("c", "w"), /another host/);
  assert.deepEqual(asked, [ASSETS]);
});

test("retries when Adobe is busy, and explains a refusal without retrying", async () => {
  const busy = new Response(null, { status: 429, headers: { "Retry-After": "0.01" } });
  const retried = fakeAdobe({ "/v2/catalog": [busy, guarded({ id: "c" })] });
  assert.equal(await retried.client.getCatalogId(), "c");

  const refused = fakeAdobe({ "/v2/catalog": [new Response(null, { status: 403 })] });
  await assert.rejects(refused.client.getCatalogId(), /not be entitled/);
  assert.equal(refused.asked.length, 1);
});
