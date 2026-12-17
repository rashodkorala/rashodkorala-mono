import type { ImageSize } from "./jpeg.ts";

/** Draws the photographer's name on a JPEG and returns the new JPEG, at the same size. */
export type Watermark = (jpeg: Uint8Array<ArrayBuffer>, size: ImageSize) => Promise<Uint8Array<ArrayBuffer>>;

/** Fractions of the photo's longer edge. */
const MARK_WIDTH = 0.2;
const MARGIN = 0.024;

/** The gallery shows every photo cropped to this shape: `aspect-[3/4]` in PhotoGallery.tsx. */
const CARD_RATIO = 3 / 4;

const JPEG_QUALITY = 85;

export interface Placement {
  width: number;
  right: number;
  bottom: number;
}

/**
 * Puts the name in the bottom right corner. Where a gallery card would cut it in half, it moves
 * inside the card instead, so a card shows the whole name or none of it.
 * @param markRatio The name's width divided by its height.
 */
export function placeMark(photo: ImageSize, markRatio: number): Placement {
  const longEdge = Math.max(photo.width, photo.height);
  const width = Math.round(longEdge * MARK_WIDTH);
  const height = Math.ceil(width / markRatio);
  const margin = Math.round(longEdge * MARGIN);
  const croppedX = Math.max(0, (photo.width - photo.height * CARD_RATIO) / 2);
  const croppedY = Math.max(0, (photo.height - photo.width / CARD_RATIO) / 2);
  const offset = (cropped: number, markSize: number) =>
    cropped >= margin + markSize ? margin : margin + Math.ceil(cropped);
  return { width, right: offset(croppedX, width), bottom: offset(croppedY, height) };
}

/** @param mark A PNG of the name on a transparent background, with no empty border. */
export function createWatermark(images: Pick<ImagesBinding, "input">, mark: Uint8Array<ArrayBuffer>): Watermark {
  // A PNG starts with its width and height at fixed positions.
  const header = new DataView(mark.buffer, mark.byteOffset, mark.byteLength);
  const markRatio = header.getUint32(16) / header.getUint32(20);
  const stream = (bytes: Uint8Array<ArrayBuffer>) => new Blob([bytes]).stream();
  return async (jpeg, size) => {
    const { width, right, bottom } = placeMark(size, markRatio);
    const result = await images
      .input(stream(jpeg))
      .draw(images.input(stream(mark)).transform({ width }), { right, bottom })
      .output({ format: "image/jpeg", quality: JPEG_QUALITY });
    return new Uint8Array(await result.response().arrayBuffer());
  };
}
