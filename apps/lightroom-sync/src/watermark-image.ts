import dataUrl from "./watermark.png?inline";

/** The name drawn on every photo, built into the Worker. Rendered by `pnpm images` in packages/brand. */
export function watermarkPng(): Uint8Array<ArrayBuffer> {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}
