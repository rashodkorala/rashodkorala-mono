"use server"

import { requestSync, syncOutcomeSchema, type PhotoSyncOutcome } from "@/lib/lightroom-sync"
import { createClient } from "@/lib/supabase/server"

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

  try {
    return syncOutcomeSchema.parse(await requestSync("POST", "/sync"))
  } catch (error) {
    return failure(error instanceof Error ? error.message : String(error))
  }
}
