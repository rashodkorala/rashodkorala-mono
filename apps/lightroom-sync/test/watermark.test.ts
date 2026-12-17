import assert from "node:assert/strict";
import { test } from "node:test";
import type { ImageSize } from "../src/jpeg.ts";
import { placeMark } from "../src/watermark.ts";

const MARK_RATIO = 10;

/** Which part of the name a 3:4 gallery card shows: its left, right, top and bottom edges against the card's. */
function shownInCard(photo: ImageSize): "all" | "none" | "part" {
  const { width, right, bottom } = placeMark(photo, MARK_RATIO);
  const height = width / MARK_RATIO;
  const cropX = Math.max(0, (photo.width - photo.height * 0.75) / 2);
  const cropY = Math.max(0, (photo.height - photo.width / 0.75) / 2);
  if (right >= cropX && bottom >= cropY) return "all";
  if (right + width <= cropX || bottom + height <= cropY) return "none";
  return "part";
}

test("sits in the corner, sized by the longer edge", () => {
  assert.deepEqual(placeMark({ width: 2048, height: 1365 }, MARK_RATIO), { width: 410, right: 49, bottom: 49 });
  assert.deepEqual(placeMark({ width: 1365, height: 2048 }, MARK_RATIO), { width: 410, right: 49, bottom: 49 });
});

test("moves inside the gallery card when the card would cut it in half", () => {
  // A 4:5 photo loses 51 pixels on each side.
  assert.deepEqual(placeMark({ width: 1638, height: 2048 }, MARK_RATIO), { width: 410, right: 100, bottom: 49 });
});

test("no photo shape shows part of the name in a gallery card, or pushes it off the photo", () => {
  for (let ratio = 0.4; ratio <= 2.5; ratio += 0.01) {
    const photo =
      ratio < 1 ? { width: Math.round(2048 * ratio), height: 2048 } : { width: 2048, height: Math.round(2048 / ratio) };
    const shape = `${photo.width}x${photo.height}`;
    assert.notEqual(shownInCard(photo), "part", shape);
    const { width, right, bottom } = placeMark(photo, MARK_RATIO);
    assert.ok(right + width <= photo.width && bottom + width / MARK_RATIO <= photo.height, shape);
  }
});
