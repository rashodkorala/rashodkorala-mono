import { ErrorNote } from "@/components/dashboard/error-note"
import { SyncPhotosButton } from "@/components/dashboard/sync-photos-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ADOBE_SIGN_IN_HELP } from "@/lib/adobe-sign-in-help"
import { timeAgo } from "@/lib/format-time"
import { getPhotoCounts, getPhotoSyncStatus, type PhotoCounts, type PhotoSyncStatus } from "@/lib/lightroom-sync"

/** What is on the live photo site, and whether the Lightroom sync is healthy. */
export async function PhotosCard() {
  const [counts, status] = await Promise.allSettled([getPhotoCounts(), getPhotoSyncStatus()])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photos</CardTitle>
        <CardDescription>From your Lightroom album Website</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {counts.status === "fulfilled" ? (
          <Counts counts={counts.value} />
        ) : (
          <ErrorNote title="Photos could not be counted." error={counts.reason} />
        )}
        {status.status === "fulfilled" ? (
          <LastSync lastSync={status.value.lastSync} />
        ) : (
          <ErrorNote title="The last sync is unknown." error={status.reason} />
        )}
        <SyncPhotosButton />
        {status.status === "fulfilled" && counts.status === "fulfilled" && counts.value.withoutCategory > 0 && (
          <p className="text-xs text-muted-foreground">
            Titles and categories come from Lightroom. Category keywords are{" "}
            {status.value.categoryKeywords.map((keyword) => keyword.replaceAll("_", " ")).join(", ")}.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function Counts({ counts }: { counts: PhotoCounts }) {
  const rows = [
    ["On the site", counts.total],
    ["Without a title", counts.withoutTitle],
    ["Without a category", counts.withoutCategory],
  ] as const
  return (
    <dl className="divide-y text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between py-2 first:pt-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums">{value.toLocaleString("en")}</dd>
        </div>
      ))}
    </dl>
  )
}

function LastSync({ lastSync }: { lastSync: PhotoSyncStatus["lastSync"] }) {
  if (!lastSync) return <p className="text-sm">No sync has finished yet.</p>
  const when = timeAgo(lastSync.finishedAt)
  const { outcome } = lastSync
  if (!outcome.ok) {
    const error = outcome.accessLost ? `${outcome.error}. ${ADOBE_SIGN_IN_HELP}` : outcome.error
    return <ErrorNote title={`The last sync failed ${when}.`} error={error} />
  }
  const unfinished = outcome.failed + outcome.remaining
  return (
    <p className="text-sm">
      Last synced {when}.{unfinished > 0 && ` ${unfinished} not copied yet.`}
    </p>
  )
}
