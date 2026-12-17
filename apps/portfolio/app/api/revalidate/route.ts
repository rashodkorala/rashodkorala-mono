import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

/**
 * Clears every cached page after a CMS save, so the next visit shows it.
 *
 * Pages are cached only as finished HTML in Workers Cache, which has no daily write limit. Keep
 * data out of `unstable_cache`: it needs a KV store, where each clear writes a marker per tag, and
 * the free plan allows 1,000 KV writes a day, shared with the photo sync. About 40 saves used them
 * all up, and after that saves no longer reached the site.
 */
export async function POST(request: Request) {
  const secret = process.env.PORTFOLIO_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: "Revalidation is not configured" },
      { status: 503 }
    )
  }

  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  revalidatePath("/", "layout")

  return NextResponse.json({ revalidated: true })
}
