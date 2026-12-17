/** A minimal JPEG: an EXIF segment holding "GPS", a table, the frame that holds the size, then image data. */
export function jpeg(width: number, height: number, frameMarker = 0xc0): Uint8Array<ArrayBuffer> {
  const high = (value: number) => value >> 8;
  const low = (value: number) => value & 0xff;
  return new Uint8Array([
    ...[0xff, 0xd8],
    ...[0xff, 0xe1, 0, 5, 0x47, 0x50, 0x53],
    ...[0xff, 0xc4, 0, 3, 9],
    ...[0xff, frameMarker, 0, 9, 8, high(height), low(height), high(width), low(width), 3, 0],
    ...[0xff, 0xda, 0, 2, 7, 7, 0xff, 0xd9],
  ]);
}
