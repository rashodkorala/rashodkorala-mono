import { z } from "zod";
import type { LightroomAsset } from "./lightroom.ts";

export const CATEGORIES = [
  "architecture",
  "nature",
  "street",
  "travel",
  "wildlife",
  "night",
  "abstract",
  "interior_spaces",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Raise this when the sync changes how it prepares files, so every photo is prepared again. */
const FILE_FORMAT = 2;

export interface Photo {
  id: string;
  /** Changes whenever the photo is edited in Lightroom, or FILE_FORMAT is raised. */
  version: string;
  title: string | null;
  caption: string | null;
  categories: Category[];
}

// Adobe publishes no schema for these fields. XMP text can be a plain string or a map of
// languages, and a keyword list can be an array or a map with the keywords as its keys.
const xmpText = z.union([z.string(), z.object({ "x-default": z.string() }).transform((text) => text["x-default"])]);
const xmpList = z.union([z.array(z.string()), z.record(z.string(), z.unknown()).transform((map) => Object.keys(map))]);

const payloadSchema = z.object({
  xmp: z
    .object({
      dc: z
        .object({ title: xmpText.optional(), description: xmpText.optional(), subject: xmpList.optional() })
        .optional(),
    })
    .optional(),
});

/** Keeps only what the site shows, so GPS coordinates and people's names never leave this function. */
export function toPhoto(asset: LightroomAsset): Photo {
  const dc = payloadSchema.parse(asset.payload).xmp?.dc;
  const keywords = new Set((dc?.subject ?? []).map((keyword) => keyword.trim().toLowerCase().replace(/[\s-]+/g, "_")));
  return {
    id: asset.id,
    version: `f${FILE_FORMAT}-${asset.updated}`,
    title: dc?.title?.trim() || null,
    caption: dc?.description?.trim() || null,
    categories: CATEGORIES.filter((category) => keywords.has(category)),
  };
}
