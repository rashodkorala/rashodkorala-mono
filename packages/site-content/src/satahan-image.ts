/**
 * Which picture stands for a Satahan entry, and where its files live. The portfolio shows this
 * picture on the index and the entry page, and the CMS draws it into the entry's share card.
 */

/** The fields of a `case_studies` row that decide its picture. */
export interface EntryImageFields {
  cover_path?: string | null
  gallery?: unknown[] | null
  content_md?: string | null
}

/**
 * An entry's picture, as stored: a `media` bucket path, an absolute URL, or a portfolio
 * `/public` path. "hero" is a cover or gallery image; "inline" is the body's first image,
 * which the entry page does not repeat as its hero.
 */
export interface EntryImage {
  source: string
  variant: "hero" | "inline"
}

export function entryImage(entry: EntryImageFields): EntryImage | null {
  const cover = entry.cover_path?.trim()
  if (cover) return { source: cover, variant: "hero" }
  const fromGallery = entry.gallery?.find((g): g is string => typeof g === "string" && !!g.trim())
  if (fromGallery) return { source: fromGallery.trim(), variant: "hero" }
  const inline = firstImageSrcFromMarkdown(entry.content_md)
  if (inline) return { source: inline, variant: "inline" }
  return null
}

/**
 * Public URL for a stored image source. Absolute URLs pass through, and so do root-relative
 * paths ("/about.jpg"), which point at the portfolio's own `public/` files.
 */
export function mediaUrl(raw: string, supabaseUrl: string): string {
  const path = raw.trim()
  if (!path) return ""
  if (/^https?:\/\//i.test(path)) return path
  if (/^\/(?!\/)/.test(path)) return path
  const base = supabaseUrl.replace(/\/+$/, "")
  if (!base) return path
  if (path.startsWith("storage/v1/")) return `${base}/${path}`
  return `${base}/storage/v1/object/public/media/${path}`
}

/**
 * First image source found in markdown or loose HTML.
 * Does not parse reference-style images. Strips fenced code blocks first.
 */
export function firstImageSrcFromMarkdown(md: string | null | undefined): string | null {
  if (!md?.trim()) return null

  let text = md.replace(/```[\s\S]*?```/g, " ")
  text = text.replace(/^~~~[\s\S]*?~~~/gm, " ")

  const mdImg = text.match(/!\[[^\]]*\]\(([^)]+)\)/)
  if (mdImg?.[1]) {
    const raw = stripMarkdownLinkTarget(mdImg[1])
    if (raw) return raw
  }

  const htmlImg = text.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i)
  if (htmlImg?.[1]?.trim()) return htmlImg[1].trim()

  return null
}

/** `url`, `<url>`, or `url "optional title"` */
function stripMarkdownLinkTarget(inner: string): string | null {
  let u = inner.trim()
  if (!u) return null
  const angle = u.match(/^<([^>]+)>$/)
  if (angle?.[1]) u = angle[1].trim()
  const withTitle = u.match(/^(\S+)(?:\s+["'][^"']*["'])?$/)
  if (withTitle?.[1]) return withTitle[1].trim()
  return u
}
