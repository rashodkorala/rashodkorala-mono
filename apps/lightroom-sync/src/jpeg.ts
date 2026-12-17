export interface ImageSize {
  width: number;
  height: number;
}

/** Reads the pixel size from a JPEG's header. Throws when the bytes are not a JPEG. */
export function readJpegSize(bytes: Uint8Array): ImageSize {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 4 || view.getUint16(0) !== 0xffd8) throw new Error("The file is not a JPEG");
  let offset = 2;
  while (offset + 9 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1] ?? 0;
    // SOF0 to SOF15 hold the size, except the three codes in that range used for other tables.
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return { height: view.getUint16(offset + 5), width: view.getUint16(offset + 7) };
    offset += 2 + view.getUint16(offset + 2);
  }
  throw new Error("The JPEG has no size in its header");
}

const APP0 = 0xe0;
const APP2 = 0xe2;
const APP14 = 0xee;
const APP15 = 0xef;
const COMMENT = 0xfe;
const START_OF_SCAN = 0xda;

/**
 * Removes everything a camera or Lightroom may have written into the file, such as GPS
 * coordinates, names and serial numbers. Keeps only the segments that affect how it looks.
 */
export function stripMetadata(bytes: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const kept = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1] ?? 0;
    if (marker === START_OF_SCAN) {
      kept.push(bytes.subarray(offset));
      return concat(kept);
    }
    const end = offset + 2 + view.getUint16(offset + 2);
    const segment = bytes.subarray(offset, end);
    if (!isMetadata(marker, segment)) kept.push(segment);
    offset = end;
  }
  throw new Error("The JPEG has no image data");
}

function isMetadata(marker: number, segment: Uint8Array): boolean {
  if (marker === COMMENT) return true;
  if (marker < APP0 || marker > APP15) return false;
  // APP0 is the JPEG header, APP14 tells how colours are stored, and APP2 can hold the colour profile.
  if (marker === APP0 || marker === APP14) return false;
  return !(marker === APP2 && new TextDecoder().decode(segment.subarray(4, 15)) === "ICC_PROFILE");
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const joined = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
}
