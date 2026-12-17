import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { ChartDeviceBreakdown } from "@/components/chart-device-breakdown"
import { ChartTopPages } from "@/components/chart-top-pages"
import { ErrorNote } from "@/components/dashboard/error-note"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAnalyticsSummary } from "@/lib/actions/analytics"

/** The last 30 days on both public sites. */
export async function Visitors() {
  const analytics = await getAnalyticsSummary().catch((error: unknown) => {
    console.error("Analytics summary error:", error)
    return error instanceof Error ? error : new Error(String(error))
  })
  if (analytics instanceof Error) return <ErrorNote title="Visitor numbers are unavailable." error={analytics} />

  const viewsOf = (domain: string) => analytics.topDomains.find((entry) => entry.domain === domain)?.views ?? 0
  const totals = [
    ["Visitors", analytics.uniqueVisitors],
    ["Visits", analytics.uniqueSessions],
    ["Portfolio page views", viewsOf("www.rashodkorala.com")],
    ["Photo site page views", viewsOf("photos.rashodkorala.com")],
  ] as const

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {totals.map(([label, value]) => (
          <Card key={label} className="py-5">
            <CardHeader className="px-5">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{value.toLocaleString("en")}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <ChartAreaInteractive analytics={analytics} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartTopPages analytics={analytics} />
        <ChartDeviceBreakdown analytics={analytics} />
      </div>
    </div>
  )
}
