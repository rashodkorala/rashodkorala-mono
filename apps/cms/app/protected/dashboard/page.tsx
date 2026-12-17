import { Suspense } from "react"

import { PhotosCard } from "@/components/dashboard/photos-card"
import { Visitors } from "@/components/dashboard/visitors"
import { WorkCard } from "@/components/dashboard/work-card"
import { Skeleton } from "@/components/ui/skeleton"

// Each part loads on its own, so slow visitor numbers never hold back the drafts.
export default function DashboardPage() {
  return (
    <div className="space-y-8 p-4 lg:p-6">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <Suspense fallback={<Skeleton className="h-96 rounded-xl lg:col-span-2" />}>
          <WorkCard />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
          <PhotosCard />
        </Suspense>
      </div>
      <section className="space-y-4">
        <h2 className="font-semibold">Visitors, last 30 days</h2>
        <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
          <Visitors />
        </Suspense>
      </section>
    </div>
  )
}
