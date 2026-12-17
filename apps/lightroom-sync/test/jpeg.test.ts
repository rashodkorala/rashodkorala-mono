import assert from "node:assert/strict";
import { test } from "node:test";
import { readJpegSize } from "../src/jpeg.ts";
import { jpeg } from "./fixtures.ts";

test("reads the size of baseline and progressive JPEGs", () => {
  assert.deepEqual(readJpegSize(jpeg(1638, 2048)), { width: 1638, height: 2048 });
  assert.deepEqual(readJpegSize(jpeg(640, 512, 0xc2)), { width: 640, height: 512 });
});

test("rejects anything that is not a complete JPEG header", () => {
  assert.throws(() => readJpegSize(new TextEncoder().encode("<html>error</html>")), /not a JPEG/);
  assert.throws(() => readJpegSize(new Uint8Array()), /not a JPEG/);
  assert.throws(() => readJpegSize(jpeg(10, 10).subarray(0, 14)), /no size/);
});
