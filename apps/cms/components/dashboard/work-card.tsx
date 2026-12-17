import Link from "next/link"
import { IconPlus } from "@tabler/icons-react"

import { ErrorNote } from "@/components/dashboard/error-note"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getCaseStudies } from "@/lib/actions/case-studies"
import { getProjects } from "@/lib/actions/projects"
import { timeAgo } from "@/lib/format-time"
import { getPublishIssues } from "@/lib/satahan-requirements"
import type { CaseStudyKind } from "@/lib/types/case-study"

const RECENT_COUNT = 5

const KIND_LABELS: Record<CaseStudyKind, string> = {
  case_study: "Case study",
  article: "Article",
  note: "Note",
}

interface WorkItem {
  id: string
  title: string
  type: string
  href: string
  status: "draft" | "published" | "archived"
  updatedAtMs: number
  /** What a draft still needs before it can be published. */
  missing: string[]
}

async function getWork(): Promise<WorkItem[]> {
  const [projects, entries] = await Promise.all([getProjects(), getCaseStudies()])
  return [
    ...projects.map((project) => ({
      id: project.id,
      title: project.title,
      type: "Project",
      href: `/protected/projects/${project.slug}`,
      status: project.status,
      updatedAtMs: Date.parse(project.updatedAt),
      missing: [],
    })),
    ...entries.map((entry) => ({
      id: entry.id,
      title: entry.title,
      type: KIND_LABELS[entry.kind],
      href: `/protected/satahan/${entry.slug}`,
      status: entry.status,
      updatedAtMs: Date.parse(entry.updatedAt),
      missing: getPublishIssues(entry).map((issue) => issue.message),
    })),
  ].sort((a, b) => b.updatedAtMs - a.updatedAtMs)
}

/** Drafts to finish, then the latest edits to what is already published. */
export async function WorkCard() {
  const work = await getWork().catch((error: unknown) => {
    console.error("[dashboard] could not load projects and entries:", error)
    return error instanceof Error ? error : new Error(String(error))
  })

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="whitespace-nowrap">Your work</CardTitle>
        <CardAction className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/protected/projects/new">
              <IconPlus />
              Project
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/protected/satahan/new">
              <IconPlus />
              Entry
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-6">
        {work instanceof Error ? (
          <ErrorNote title="Your work could not be loaded." error={work} />
        ) : (
          <>
            <WorkList
              title="Drafts"
              items={work.filter((item) => item.status === "draft")}
              empty="No drafts. Everything is published or archived."
            />
            <WorkList
              title="Recently edited"
              items={work.filter((item) => item.status === "published").slice(0, RECENT_COUNT)}
              empty="Nothing is published yet."
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

function WorkList({ title, items, empty }: { title: string; items: WorkItem[]; empty: string }) {
  return (
    <section>
      <h3 className="mb-1 text-sm text-muted-foreground">{title}</h3>
      {items.length === 0 ? (
        <p className="py-2 text-sm">{empty}</p>
      ) : (
        <ul className="-mx-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex items-baseline justify-between gap-4 rounded-md px-2 py-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.type}
                    {item.status === "draft" && item.missing.length > 0 && `, needs ${item.missing.join(", ").toLowerCase()}`}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(item.updatedAtMs)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
