"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { IconRefresh } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { syncPhotos } from "@/lib/actions/lightroom-sync"
import type { PhotoSyncOutcome } from "@/lib/lightroom-sync"
import { ADOBE_SIGN_IN_HELP } from "@/lib/adobe-sign-in-help"
import { cn } from "@/lib/utils"

const photoCount = (count: number) => `${count} photo${count === 1 ? "" : "s"}`

function summarize(outcome: PhotoSyncOutcome): { text: string; isProblem: boolean } {
  if (!outcome.ok) {
    return {
      text: ["Sync failed.", outcome.error, outcome.accessLost && ADOBE_SIGN_IN_HELP].filter(Boolean).join(" "),
      isProblem: true,
    }
  }
  const changes = [
    outcome.added > 0 && `${outcome.added} added`,
    outcome.updated > 0 && `${outcome.updated} updated`,
    outcome.removed > 0 && `${outcome.removed} removed`,
  ].filter(Boolean)
  const problems = [
    outcome.failed > 0 && `${photoCount(outcome.failed)} could not be copied. Sync again to retry.`,
    outcome.remaining > 0 && `${photoCount(outcome.remaining)} still to copy. Sync again to continue.`,
  ].filter(Boolean)
  const result = changes.length > 0 ? `${changes.join(", ")}.` : problems.length > 0 ? "" : "Already up to date."
  return { text: [result, ...problems].filter(Boolean).join(" "), isProblem: problems.length > 0 }
}

/** Copies the Lightroom "Website" album to the photo storage. */
export function SyncPhotosButton() {
  const router = useRouter()
  const [isSyncing, startSync] = useTransition()
  const [message, setMessage] = useState<{ text: string; isProblem: boolean } | null>(null)

  const sync = () => {
    setMessage(null)
    startSync(async () => {
      try {
        setMessage(summarize(await syncPhotos()))
        router.refresh()
      } catch {
        setMessage({ text: "Sync failed. The CMS did not answer.", isProblem: true })
      }
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button variant="outline" onClick={sync} disabled={isSyncing}>
        <IconRefresh className={cn(isSyncing && "animate-spin motion-reduce:animate-none")} />
        {isSyncing ? "Syncing photos" : "Sync photos"}
      </Button>
      <p
        role="status"
        className={cn("min-w-0 text-sm break-words", message?.isProblem ? "text-red-500" : "text-muted-foreground")}
      >
        {message?.text ?? (isSyncing ? "Copying your Website album from Lightroom." : "")}
      </p>
    </div>
  )
}
