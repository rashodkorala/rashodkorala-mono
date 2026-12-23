/**
 * Layout of the public `media` bucket. The browser uploads into these folders, and the server
 * actions check that every path they are handed is a fresh upload in the folder they expect.
 */

export const MEDIA_BUCKET = "media"

export type MediaKind = "image" | "video"

export interface UploadedMedia {
  path: string
  publicUrl: string
  kind: MediaKind
}

export const mediaFolder = {
  projectMedia: "projects/media",
  aboutAvatar: "about/avatar",
  caseStudyCover: (slug: string) => `case-studies/${slug}/cover`,
  caseStudyAssets: (slug: string) => `case-studies/${slug}/assets`,
  caseStudyBeforeAfter: (slug: string) => `case-studies/${slug}/before-after`,
  /** Drawn by the CMS (lib/share-card.ts), never uploaded from the browser. */
  caseStudyShare: (slug: string) => `case-studies/${slug}/share`,
}

const UPLOAD_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[A-Za-z0-9]+$/

/** Returns `value` when it is `{folder}/{uuid}.{ext}`, the only shape `uploadMedia` produces. */
export function parseUploadedPath(value: unknown, folder: string): string {
  if (
    typeof value === "string" &&
    value.startsWith(`${folder}/`) &&
    UPLOAD_NAME.test(value.slice(folder.length + 1)) &&
    !value.split("/").some((segment) => segment === "" || segment === "." || segment === "..")
  ) {
    return value
  }
  throw new Error(`Invalid upload path, expected a file in ${folder}/`)
}
