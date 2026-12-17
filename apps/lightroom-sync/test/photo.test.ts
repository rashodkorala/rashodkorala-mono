import assert from "node:assert/strict";
import { test } from "node:test";
import { toPhoto } from "../src/photo.ts";

const asset = (payload: Record<string, unknown>) => ({ id: "1", updated: "v1", payload });

test("keywords that match a site category become its categories", () => {
  const photo = toPhoto(asset({ xmp: { dc: { subject: ["Street", "Interior Spaces", "Canon"] } } }));
  assert.deepEqual(photo.categories, ["street", "interior_spaces"]);
});

test("keywords can also arrive as a map", () => {
  assert.deepEqual(toPhoto(asset({ xmp: { dc: { subject: { night: true } } } })).categories, ["night"]);
});

test("an empty title or caption stays empty, and the file name is not used", () => {
  const photo = toPhoto(asset({ importSource: { fileName: "_MG_0828.CR3" }, xmp: { dc: { title: " " } } }));
  assert.equal(photo.title, null);
  assert.equal(photo.caption, null);
});

test("location and people's names are dropped", () => {
  const photo = toPhoto(
    asset({ location: { latitude: 47.5, longitude: -52.7 }, people: ["Someone"], xmp: { dc: { title: "Harbour" } } }),
  );
  assert.deepEqual(photo, { id: "1", version: "f2-v1", title: "Harbour", caption: null, categories: [] });
});
