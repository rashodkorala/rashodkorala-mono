import assert from "node:assert/strict";
import { test } from "node:test";
import { readJpegSize, stripMetadata } from "../src/jpeg.ts";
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

test("strips camera data and comments, and keeps the picture", () => {
  const comment = [0xff, 0xfe, 0, 4, 0x68, 0x69];
  const source = jpeg(1638, 2048);
  const withComment = new Uint8Array([...source.subarray(0, 2), ...comment, ...source.subarray(2)]);
  const result = stripMetadata(withComment);
  assert.equal(new TextDecoder("latin1").decode(result).includes("GPS"), false);
  assert.deepEqual(readJpegSize(result), { width: 1638, height: 2048 });
  assert.equal(result.length, source.length - 7);
  assert.deepEqual([...result.subarray(-8)], [...source.subarray(-8)]);
});

test("keeps the colour profile but not other data stored the same way", () => {
  const segment = (text: string) => [0xff, 0xe2, 0, text.length + 2, ...new TextEncoder().encode(text)];
  const source = jpeg(10, 10);
  const result = stripMetadata(
    new Uint8Array([...source.subarray(0, 2), ...segment("ICC_PROFILE\0abc"), ...segment("MPF\0secret-data"), ...source.subarray(2)]),
  );
  const text = new TextDecoder("latin1").decode(result);
  assert.equal(text.includes("ICC_PROFILE"), true);
  assert.equal(text.includes("secret-data"), false);
});

test("refuses a JPEG that ends before its picture", () => {
  assert.throws(() => stripMetadata(jpeg(10, 10).subarray(0, 14)), /no image data/);
});
