import { ImageResponse } from "next/og"
import {
  ENTRY_CARD_HEIGHT,
  ENTRY_CARD_VERSION,
  ENTRY_CARD_WIDTH,
  entryCard,
  type EntryCardContent,
  type EntryKind,
} from "@rashodkorala/brand/entry-card"
import { entryCardFonts } from "@rashodkorala/brand/entry-card-fonts"
import { imageRouteUrl, isResizable } from "@rashodkorala/image/shared"
import { entryImage, mediaUrl } from "@rashodkorala/site-content/satahan-image"
import type { createClient } from "@/lib/supabase/server"
import { portfolioOrigin } from "@/lib/portfolio-origin"
import { MEDIA_BUCKET, mediaFolder } from "@/lib/storage/media"

/**
 * Each published Satahan entry's share card: drawn here, stored in the media bucket, and named
 * by the entry's `share_image_path`, which the portfolio puts in og:image. The file name is a
 * hash of everything drawn on the card, so a card is only drawn again when one of those changes,
 * and a new one never collides with a copy a platform has cached.
 */

type Supabase = Awaited<ReturnType<typeof createClient>>

const CARD_COLUMNS = "id, slug, title, kind, status, summary, in_short, published_at, cover_path, gallery, content_md, share_image_path"

interface CardRow {
  id: string
  slug: string
  title: string
  kind: EntryKind | null
  status: string
  summary: string | null
  in_short: string | null
  published_at: string | null
  cover_path: string | null
  gallery: unknown[] | null
  content_md: string | null
  share_image_path: string | null
}

interface CardPlan {
  content: Omit<EntryCardContent, "image">
  /** The picture's public URL, or null for a card without one. */
  imageUrl: string | null
}

const YEAR_SECONDS = "31536000"

function planCard(row: CardRow & { published_at: string }): CardPlan {
  const image = entryImage(row)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
  return {
    content: {
      title: row.title.trim(),
      kind: row.kind ?? "case_study",
      publishedAt: row.published_at,
      summary: row.summary?.trim() || row.in_short?.trim() || null,
    },
    imageUrl: image ? mediaUrl(image.source, supabaseUrl) : null,
  }
}

async function cardKey(plan: CardPlan): Promise<string> {
  // The summary is only drawn on cards without a picture.
  const drawn = {
    version: ENTRY_CARD_VERSION,
    ...plan.content,
    summary: plan.imageUrl ? null : plan.content.summary,
    imageUrl: plan.imageUrl,
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(drawn)))
  return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("")
}

/**
 * The picture as a data: URI satori can draw. Media bucket files and portfolio files go through
 * the portfolio's /img route, which turns any format into a JPEG at the widest ladder width, so
 * a wide picture still fills the frame's height sharply.
 */
async function loadImage(imageUrl: string): Promise<string> {
  const origin = portfolioOrigin()
  let url = imageUrl
  if (isResizable(imageUrl)) {
    if (!origin) throw new Error("PORTFOLIO_URL isn't set, so the picture can't be resized")
    url = new URL(imageRouteUrl(imageUrl, 2048), origin).href
  } else if (imageUrl.startsWith("/")) {
    throw new Error(`The picture ${imageUrl} isn't a file the portfolio can resize`)
  }

  const response = await fetch(url, { headers: { Accept: "image/jpeg,image/png" } })
  if (!response.ok) throw new Error(`Couldn't load the picture (${response.status} from ${url})`)
  const type = response.headers.get("content-type")?.split(";")[0].trim() ?? ""
  if (type !== "image/jpeg" && type !== "image/png") {
    throw new Error(`The picture is ${type || "an unknown type"}; a share card needs a JPEG or PNG`)
  }
  const bytes = new Uint8Array(await response.arrayBuffer())
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return `data:${type};base64,${btoa(binary)}`
}

async function drawCard(plan: CardPlan): Promise<Uint8Array> {
  const image = plan.imageUrl ? await loadImage(plan.imageUrl) : null
  const response = new ImageResponse(entryCard({ ...plan.content, image }), {
    width: ENTRY_CARD_WIDTH,
    height: ENTRY_CARD_HEIGHT,
    fonts: entryCardFonts(),
  })
  return new Uint8Array(await response.arrayBuffer())
}

/**
 * Makes the entry's share card match what it should show, and points `share_image_path` at it.
 * Drafts keep whatever they had: they are not shared, and their date is not set until they publish.
 * Cards of the entry's that are no longer used are removed.
 */
async function syncShareCard(supabase: Supabase, row: CardRow): Promise<void> {
  if (row.status !== "published" || !row.published_at) return

  const plan = planCard({ ...row, published_at: row.published_at })
  const folder = mediaFolder.caseStudyShare(row.slug)
  const name = `${await cardKey(plan)}.png`
  const path = `${folder}/${name}`
  if (row.share_image_path === path) return

  const bucket = supabase.storage.from(MEDIA_BUCKET)
  const { data: files, error: listError } = await bucket.list(folder)
  if (listError) throw new Error(`Couldn't list the old share images: ${listError.message}`)

  if (!files?.some((file) => file.name === name)) {
    const png = await drawCard(plan)
    const { error } = await bucket.upload(path, png, { contentType: "image/png", cacheControl: YEAR_SECONDS })
    if (error) throw new Error(`Couldn't upload the share image: ${error.message}`)
  }

  const { error: updateError } = await supabase.from("case_studies").update({ share_image_path: path }).eq("id", row.id)
  if (updateError) throw new Error(`Couldn't save the share image: ${updateError.message}`)

  const stale = (files ?? []).filter((file) => file.name !== name).map((file) => `${folder}/${file.name}`)
  if (stale.length > 0) {
    const { error } = await bucket.remove(stale)
    if (error) console.warn(`[share-card] couldn't remove old share images of /${row.slug}:`, error.message)
  }
}

/**
 * Brings one entry's share card up to date. The entry itself is already saved, so a failure is
 * returned as a message for the editor to show rather than thrown.
 */
export async function refreshShareCard(supabase: Supabase, id: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.from("case_studies").select(CARD_COLUMNS).eq("id", id).single()
    if (error || !data) throw new Error(`Couldn't read the entry: ${error?.message ?? "not found"}`)
    await syncShareCard(supabase, data as CardRow)
    return null
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.warn(`[share-card] entry ${id}:`, message)
    return message
  }
}

export interface ShareCardsRefresh {
  checked: number
  failed: { title: string; error: string }[]
}

/** Brings every published entry's share card up to date, one at a time. */
export async function refreshAllShareCards(supabase: Supabase, userId: string): Promise<ShareCardsRefresh> {
  const { data, error } = await supabase
    .from("case_studies")
    .select("id, title")
    .eq("user_id", userId)
    .eq("status", "published")
  if (error) throw new Error(`Couldn't list the published entries: ${error.message}`)

  const failed: ShareCardsRefresh["failed"] = []
  for (const entry of data ?? []) {
    const message = await refreshShareCard(supabase, entry.id)
    if (message) failed.push({ title: entry.title, error: message })
  }
  return { checked: data?.length ?? 0, failed }
}
