import { revalidatePath, revalidateTag } from "next/cache"
import { NextResponse } from "next/server"
import { getAllCaseStudies } from "@/lib/supabase/case-studies"
import { getAllProjects } from "@/lib/supabase/projects"

const PROJECTS_TAG = "projects"
const CASE_STUDIES_TAG = "case-studies"
const BLOGS_TAG = "blogs-portfolio"

const STATIC_PATHS = [
  "/",
  "/projects",
  "/satahan",
  "/contact",
  "/cv",
  "/privacy",
  "/apps",
  "/apps/inkbar",
  "/apps/moov",
  "/apps/inkbar/support",
  "/apps/inkbar/privacy",
  "/inkbar",
  "/inkbar/privacy",
  "/inkbar/support",
] as const

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
}

const EXPIRE_NOW = { expire: 0 }

export async function POST(request: Request) {
  const secret = process.env.PORTFOLIO_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: "Revalidation is not configured" },
      { status: 503 }
    )
  }

  const auth = request.headers.get("authorization")
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null
  if (!token || token !== secret) {
    return unauthorized()
  }

  // A CMS save must show on the next request, so expire now instead of
  // serving stale while revalidating.
  revalidateTag(PROJECTS_TAG, EXPIRE_NOW)
  revalidateTag(CASE_STUDIES_TAG, EXPIRE_NOW)
  revalidateTag(BLOGS_TAG, EXPIRE_NOW)

  const slugPaths: string[] = []
  try {
    const [projects, caseStudies] = await Promise.all([
      getAllProjects(),
      getAllCaseStudies(),
    ])
    for (const project of projects) {
      if (!project.slug) continue
      revalidatePath(`/projects/${project.slug}`)
      slugPaths.push(`/projects/${project.slug}`)
    }
    for (const study of caseStudies) {
      if (!study.slug) continue
      revalidateTag(`case-study-${study.slug}`, EXPIRE_NOW)
      revalidatePath(`/satahan/${study.slug}`)
      slugPaths.push(`/satahan/${study.slug}`)
    }
  } catch (error) {
    console.error("[revalidate] failed to load slugs for path revalidation:", error)
  }

  revalidatePath("/", "layout")

  for (const path of STATIC_PATHS) {
    revalidatePath(path)
  }

  return NextResponse.json({
    revalidated: true,
    full: true,
    tags: [PROJECTS_TAG, CASE_STUDIES_TAG, BLOGS_TAG],
    staticPaths: STATIC_PATHS.length,
    dynamicSlugs: slugPaths.length,
  })
}
