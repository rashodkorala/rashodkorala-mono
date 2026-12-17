"use server"

import { createClient } from "@/lib/supabase/server"
import { requestPortfolioRevalidation } from "@/lib/revalidate-portfolio"
import { revalidatePath } from "next/cache"
import { MEDIA_BUCKET, mediaFolder, parseUploadedPath } from "@/lib/storage/media"
import type { Project, ProjectDB, ProjectFormData, ProjectMediaItem, ProjectStatus } from "@/lib/types/project"

function transformProject(p: ProjectDB): Project {
  return {
    id: p.id,
    userId: p.user_id,
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle,
    logo: p.logo,
    shortDescription: p.short_description,
    coverImage: p.cover_image,
    projectMedia: p.project_media || [],
    role: p.role,
    timeline: p.timeline,
    techStack: p.tech_stack || [],
    liveUrl: p.live_url,
    githubUrl: p.github_url,
    status: p.status === "published" ? "published" : "draft",
    publishedAt: p.published_at,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }
}

function publicationColumns(
  status: ProjectStatus,
  existing?: { status?: string | null; published_at?: string | null }
) {
  if (status === "published") {
    const keepExisting = existing?.status === "published" && existing.published_at
    return {
      status: "published" as const,
      published_at: keepExisting ? existing.published_at : new Date().toISOString(),
    }
  }
  return { status: "draft" as const, published_at: null }
}

/** The public URL stored for a file the browser uploaded to `projects/media/`. */
function uploadedProjectMediaUrl(supabase: Awaited<ReturnType<typeof createClient>>, path: unknown): string {
  const validPath = parseUploadedPath(path, mediaFolder.projectMedia)
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(validPath).data.publicUrl
}

function uploadedProjectMedia(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uploads: ProjectFormData["uploadedMedia"]
): ProjectMediaItem[] {
  return (uploads || []).map(({ path, kind }) => {
    if (kind !== "image" && kind !== "video") throw new Error("Invalid project media type")
    return { type: kind, url: uploadedProjectMediaUrl(supabase, path) }
  })
}

/** In the order the portfolio shows them: not placed yet first, newest first, then by position. */
export async function getProjects(): Promise<Project[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const query = supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("position", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })

  const { data, error } = await query
  if (error) throw new Error(`Failed to fetch projects: ${error.message}`)

  return (data || []).map(transformProject)
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("slug", slug)
    .eq("user_id", user.id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null
    throw new Error(`Failed to fetch project: ${error.message}`)
  }

  if (!data) return null
  return transformProject(data)
}

export async function getProjectById(id: string): Promise<Project | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null
    throw new Error(`Failed to fetch project: ${error.message}`)
  }

  if (!data) return null
  return transformProject(data)
}

export async function createProject(data: ProjectFormData): Promise<Project> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const logo = data.uploadedLogoPath ? uploadedProjectMediaUrl(supabase, data.uploadedLogoPath) : null
  const coverImage = data.uploadedCoverImagePath
    ? uploadedProjectMediaUrl(supabase, data.uploadedCoverImagePath)
    : null
  const projectMedia = uploadedProjectMedia(supabase, data.uploadedMedia)

  const payload = {
    user_id: user.id,
    slug: data.slug,
    title: data.title,
    subtitle: data.subtitle || null,
    logo,
    short_description: data.shortDescription || null,
    cover_image: coverImage,
    project_media: projectMedia,
    role: data.role || null,
    timeline: data.timeline || null,
    tech_stack: data.techStack || [],
    live_url: data.liveUrl || null,
    github_url: data.githubUrl || null,
    ...publicationColumns(data.status || "draft"),
  }

  const { data: result, error } = await supabase
    .from("projects")
    .insert(payload)
    .select()
    .single()

  if (error) throw new Error(`Failed to create project: ${error.message}`)

  revalidatePath("/protected/projects")
  await requestPortfolioRevalidation()
  return transformProject(result)
}

export async function updateProject(id: string, data: ProjectFormData): Promise<Project> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data: existing } = await supabase
    .from("projects")
    .select("logo, cover_image, project_media, status, published_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  let coverImage: string | null = existing?.cover_image ?? null
  let logo: string | null = existing?.logo ?? null
  if (data.clearLogo) {
    logo = null
  }
  if (data.uploadedLogoPath) {
    logo = uploadedProjectMediaUrl(supabase, data.uploadedLogoPath)
  }
  if (data.clearCoverImage) {
    coverImage = null
  }
  if (data.uploadedCoverImagePath) {
    coverImage = uploadedProjectMediaUrl(supabase, data.uploadedCoverImagePath)
  }

  const retainedMedia: ProjectMediaItem[] = data.existingProjectMedia || []
  const projectMedia: ProjectMediaItem[] = [...retainedMedia, ...uploadedProjectMedia(supabase, data.uploadedMedia)]

  const payload = {
    slug: data.slug,
    title: data.title,
    subtitle: data.subtitle || null,
    logo,
    short_description: data.shortDescription || null,
    cover_image: coverImage,
    project_media: projectMedia,
    role: data.role || null,
    timeline: data.timeline || null,
    tech_stack: data.techStack || [],
    live_url: data.liveUrl || null,
    github_url: data.githubUrl || null,
    ...publicationColumns(data.status || "draft", existing ?? undefined),
  }

  const { data: result, error } = await supabase
    .from("projects")
    .update(payload)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single()

  if (error) throw new Error(`Failed to update project: ${error.message}`)

  revalidatePath("/protected/projects")
  await requestPortfolioRevalidation()
  return transformProject(result)
}

export async function setProjectPublished(id: string, published: boolean): Promise<Project> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data: existing, error: existingError } = await supabase
    .from("projects")
    .select("status, published_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (existingError) throw new Error(`Failed to update project: ${existingError.message}`)

  const { data: result, error } = await supabase
    .from("projects")
    .update(publicationColumns(published ? "published" : "draft", existing))
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single()

  if (error) throw new Error(`Failed to update project: ${error.message}`)

  revalidatePath("/protected/projects")
  await requestPortfolioRevalidation()
  return transformProject(result)
}

/** Saves the order of every project, first to last. */
export async function setProjectOrder(ids: string[]): Promise<void> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { error } = await supabase.rpc("set_project_order", { project_ids: ids })
  if (error) throw new Error(`Failed to save the order: ${error.message}`)

  revalidatePath("/protected/projects")
  await requestPortfolioRevalidation()
}

export async function deleteProject(id: string): Promise<void> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) throw new Error(`Failed to delete project: ${error.message}`)

  revalidatePath("/protected/projects")
  await requestPortfolioRevalidation()
}
