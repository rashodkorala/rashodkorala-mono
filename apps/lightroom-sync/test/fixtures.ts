/** The header of a JPEG: an application segment, then the frame that holds the size. */
export function jpeg(width: number, height: number, frameMarker = 0xc0): Uint8Array<ArrayBuffer> {
  const high = (value: number) => value >> 8;
  const low = (value: number) => value & 0xff;
  return new Uint8Array([
    ...[0xff, 0xd8],
    ...[0xff, 0xe1, 0, 4, 1, 2],
    ...[0xff, 0xc4, 0, 3, 9],
    ...[0xff, frameMarker, 0, 11, 8, high(height), low(height), high(width), low(width), 3, 0],
  ]);
}
