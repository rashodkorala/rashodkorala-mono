"use client"

import { useOptimistic, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ProjectActions } from "@/components/projects/project-actions"
import { MoveButtons } from "@/components/work-editor/move-buttons"
import { setProjectOrder } from "@/lib/actions/projects"
import { moveItem } from "@/lib/list-edits"
import type { Project } from "@/lib/types/project"

/** Every project in the order the portfolio shows them. Moving one saves at once. */
export function ProjectsTable({ projects }: { projects: Project[] }) {
  const router = useRouter()
  const [saving, startSaving] = useTransition()
  const [shown, setShown] = useOptimistic(projects)

  const move = (index: number, offset: -1 | 1) => {
    const reordered = moveItem(shown, index, offset)
    startSaving(async () => {
      setShown(reordered)
      try {
        await setProjectOrder(reordered.map((project) => project.id))
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to save the order")
      }
      router.refresh()
    })
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        This is the order on your site. Use the arrows to change it. New projects start at the top.
      </p>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Order</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden sm:table-cell">Updated</TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((project, index) => {
              const subtitle = project.subtitle || project.shortDescription
              return (
                <TableRow key={project.id}>
                  <TableCell>
                    <MoveButtons
                      name={project.title}
                      index={index}
                      count={shown.length}
                      disabled={saving}
                      onMove={(offset) => move(index, offset)}
                    />
                  </TableCell>
                  <TableCell className="whitespace-normal font-medium">
                    <p>{project.title}</p>
                    {subtitle && (
                      <p className="line-clamp-2 max-w-md text-xs text-muted-foreground">{subtitle}</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={project.status === "published" ? "default" : "secondary"} className="text-xs">
                      {project.status === "published" ? "Published" : "Draft"}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {new Date(project.updatedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell>
                    <ProjectActions project={project} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
