"use server"

import { z } from "zod"
import { createClient } from "@/lib/supabase/server"

/** What the sync Worker (apps/lightroom-sync) answers to POST /sync. */
const syncOutcomeSchema = z.discriminatedUnion("ok", [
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

function failure(error: string): PhotoSyncOutcome {
  return { ok: false, accessLost: false, error }
}

/** Runs the Lightroom sync and waits for it. Failures are returned, because thrown messages are hidden in production builds. */
export async function syncPhotos(): Promise<PhotoSyncOutcome> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return failure("You are signed out of the CMS. Sign in and try again.")

  const url = process.env.LIGHTROOM_SYNC_URL?.trim()
  const secret = process.env.LIGHTROOM_SYNC_SECRET?.trim()
  if (!url || !secret) {
    return failure("Set LIGHTROOM_SYNC_URL and LIGHTROOM_SYNC_SECRET in apps/cms/.dev.vars, then restart the CMS.")
  }

  try {
    const response = await fetch(new URL("/sync", url), {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      // A redirect to another address would drop the secret.
      redirect: "manual",
    })
    if (response.status === 401) {
      return failure("The photo sync refused LIGHTROOM_SYNC_SECRET. It must match the one in apps/lightroom-sync.")
    }
    if (!response.ok) return failure(`The photo sync answered ${response.status}.`)
    return syncOutcomeSchema.parse(await response.json())
  } catch (error) {
    console.error("[lightroom-sync] request failed:", error)
    return failure("The photo sync did not answer. Check LIGHTROOM_SYNC_URL and try again.")
  }
}
