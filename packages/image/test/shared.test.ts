import assert from "node:assert/strict";
import { test } from "node:test";
import { isResizable } from "../src/shared.ts";

test("accepts local images and the Supabase media bucket", () => {
  assert.equal(isResizable("/about.jpg"), true);
  assert.equal(isResizable("/images/my photo.png"), true);
  assert.equal(isResizable("https://abc.supabase.co/storage/v1/object/public/media/projects/media/a.webp"), true);
});

test("refuses local-looking paths that a browser would read as another site", () => {
  for (const src of ["//example.com/a.jpg", "/\\example.com/a.jpg", "/\t/example.com/a.jpg", "/\n/example.com/a.jpg"]) {
    assert.equal(isResizable(src), false, JSON.stringify(src));
  }
  assert.equal(isResizable("https://example.com/a.jpg"), false);
});
