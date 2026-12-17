import { z } from "zod"

/** What the sync Worker (apps/lightroom-sync) answers to POST /sync. */
export const syncOutcomeSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    added: z.number(),
    updated: z.number(),
    removed: z.number(),
    failed: z.number(),
    remaining: z.number(),
  }),
  z.object({ ok: z.literal(false), accessLost: z.boolean(), error: z.string() }),
])

export type PhotoSyncOutcome = z.infer<typeof syncOutcomeSchema>

const syncStatusSchema = z.object({
  /** Null until the sync has run once. */
  lastSync: z.object({ finishedAt: z.number(), outcome: syncOutcomeSchema }).nullable(),
  categoryKeywords: z.array(z.string()),
})

export type PhotoSyncStatus = z.infer<typeof syncStatusSchema>

const photoListSchema = z.object({
  photos: z.array(z.object({ title: z.string().nullable(), categories: z.array(z.string()) })),
})

export interface PhotoCounts {
  total: number
  withoutTitle: number
  withoutCategory: number
}

/** The sync Worker's address and the secret its private routes need. */
export function syncConnection(): { url: string; secret: string } {
  const url = process.env.LIGHTROOM_SYNC_URL?.trim()
  const secret = process.env.LIGHTROOM_SYNC_SECRET?.trim()
  if (!url || !secret) {
    throw new Error("Set LIGHTROOM_SYNC_URL and LIGHTROOM_SYNC_SECRET in apps/cms/.dev.vars, then restart the CMS.")
  }
  return { url, secret }
}

/** Calls a private route of the sync Worker. */
export async function requestSync(method: "GET" | "POST", path: "/status" | "/sync"): Promise<unknown> {
  const { url, secret } = syncConnection()
  const response = await fetch(new URL(path, url), {
    method,
    headers: { Authorization: `Bearer ${secret}` },
    // A redirect to another address would drop the secret.
    redirect: "manual",
  }).catch((error: unknown) => {
    console.error("[lightroom-sync] request failed:", error)
    throw new Error("The photo sync did not answer. Check LIGHTROOM_SYNC_URL and try again.")
  })
  if (response.status === 401) {
    throw new Error("The photo sync refused LIGHTROOM_SYNC_SECRET. It must match the one in apps/lightroom-sync.")
  }
  if (!response.ok) throw new Error(`The photo sync answered ${response.status}.`)
  return response.json()
}

export async function getPhotoSyncStatus(): Promise<PhotoSyncStatus> {
  return syncStatusSchema.parse(await requestSync("GET", "/status"))
}

/** Counts the photos on the live site. The list can be up to a minute old. */
export async function getPhotoCounts(): Promise<PhotoCounts> {
  const response = await fetch(new URL("/photos.json", syncConnection().url))
  if (!response.ok) throw new Error(`The photo list answered ${response.status}.`)
  const { photos } = photoListSchema.parse(await response.json())
  return {
    total: photos.length,
    withoutTitle: photos.filter((photo) => !photo.title).length,
    withoutCategory: photos.filter((photo) => photo.categories.length === 0).length,
  }
}
