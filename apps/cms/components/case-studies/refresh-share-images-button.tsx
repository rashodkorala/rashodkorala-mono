"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { IconPhotoShare } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { refreshShareImages } from "@/lib/actions/case-studies"

/**
 * Draws the share card of every published entry that has none or an out-of-date one.
 * Saves do this per entry; this is for entries published before cards existed, and after
 * the card's design changes.
 */
export function RefreshShareImagesButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setBusy(true)
    try {
      const { checked, failed } = await refreshShareImages()
      if (failed.length === 0) {
        toast.success(`Share images are up to date for ${checked} published ${checked === 1 ? "entry" : "entries"}.`)
      } else {
        for (const { title, error } of failed) toast.error(`“${title}”: ${error}`)
      }
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't refresh the share images")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="outline" onClick={run} disabled={busy}>
      <IconPhotoShare className="h-4 w-4 mr-2" />
      {busy ? "Refreshing…" : "Refresh share images"}
    </Button>
  )
}
