/**
 * The share card's font files for a Vite build (the CMS), inlined into the bundle because a
 * Worker cannot read files. Node scripts read the same files through ENTRY_CARD_FONTS.
 */
import poppins from "@fontsource/poppins/files/poppins-latin-400-normal.woff?inline";
import satoshi from "../fonts/Satoshi-Light.ttf?inline";
import cormorant from "@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff?inline";
import sinhala from "@fontsource/noto-serif-sinhala/files/noto-serif-sinhala-sinhala-400-normal.woff?inline";
import { ENTRY_CARD_FONTS } from "./entry-card.ts";

const DATA_URIS: Record<(typeof ENTRY_CARD_FONTS)[number]["name"], string> = {
  Poppins: poppins,
  Satoshi: satoshi,
  "Cormorant Garamond": cormorant,
  "Noto Serif Sinhala": sinhala,
};

function bytes(dataUri: string): ArrayBuffer {
  const base64 = dataUri.slice(dataUri.indexOf(",") + 1);
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
}

/** The fonts in the shape satori and next/og take. */
export function entryCardFonts() {
  return ENTRY_CARD_FONTS.map(({ name, weight, style }) => ({ name, weight, style, data: bytes(DATA_URIS[name]) }));
}
