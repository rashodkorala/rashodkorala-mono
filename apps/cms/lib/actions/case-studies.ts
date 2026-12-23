"use server"

import { createClient } from "@/lib/supabase/server"
import { requestPortfolioRevalidation } from "@/lib/revalidate-portfolio"
import { revalidatePath } from "next/cache"
import type { CaseStudy, CaseStudyDB, CaseStudyFormData } from "@/lib/types/case-study"
import { getPublishIssues } from "@/lib/satahan-requirements"
import { syncWritingStatus } from "@/lib/notion/client"
import { MEDIA_BUCKET, mediaFolder, parseUploadedPath } from "@/lib/storage/media"
import { refreshAllShareCards, refreshShareCard, type ShareCardsRefresh } from "@/lib/share-card"

function transformCaseStudy(cs: CaseStudyDB): CaseStudy {
  return {
    id: cs.id,
    userId: cs.user_id,
    projectId: cs.project_id,
    title: cs.title,
    slug: cs.slug,
    contentMd: cs.content_md || "",
    beforeAfter: cs.before_after || { beforeImage: null, afterImage: null },
    featured: cs.featured,
    order: cs.order,
    tags: cs.tags || [],
    gallery: cs.gallery || [],
    status: cs.status ?? 'draft',
    summary: cs.summary ?? null,
    coverPath: cs.cover_path ?? null,
    role: cs.role ?? null,
    timeline: cs.timeline ?? null,
    links: cs.links ?? [],
    stack: cs.stack ?? [],
    kind: cs.kind ?? 'case_study',
    inShort: cs.in_short ?? null,
    publishedAt: cs.published_at ?? null,
    notionPageId: cs.notion_page_id ?? null,
    notionLastEditedAt: cs.notion_last_edited_at ?? null,
    notionSyncedAt: cs.notion_synced_at ?? null,
    createdAt: cs.created_at,
    updatedAt: cs.updated_at,
  }
}


export async function getCaseStudies(): Promise<CaseStudy[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const query = supabase
    .from("case_studies")
    .select("*")
    .eq("user_id", user.id)
    .order("order", { ascending: true })
    .order("created_at", { ascending: false })

  const { data, error } = await query
  if (error) throw new Error(`Failed to fetch case studies: ${error.message}`)

  return (data || []).map(transformCaseStudy)
}

export async function getCaseStudiesByProjectId(projectId: string): Promise<CaseStudy[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data, error } = await supabase
    .from("case_studies")
    .select("*")
    .eq("user_id", user.id)
    .eq("project_id", projectId)
    .order("order", { ascending: true })
    .order("created_at", { ascending: false })

  if (error) throw new Error(`Failed to fetch related case studies: ${error.message}`)
  return (data || []).map(transformCaseStudy)
}


export async function getCaseStudyById(id: string): Promise<CaseStudy | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data, error } = await supabase
    .from("case_studies")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null
    throw new Error(`Failed to fetch case study: ${error.message}`)
  }

  if (!data) return null

  return transformCaseStudy(data)
}

export async function getCaseStudyBySlug(slug: string): Promise<CaseStudy | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data, error } = await supabase
    .from("case_studies")
    .select("*")
    .eq("slug", slug)
    .eq("user_id", user.id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null
    throw new Error(`Failed to fetch case study: ${error.message}`)
  }

  if (!data) return null

  return transformCaseStudy(data)
}

export interface SaveCaseStudyResult {
  caseStudy: CaseStudy
  /** Set when the entry saved but its share image could not be made. */
  shareImageError: string | null
}

export async function createOrUpdateCaseStudy(
  formData: CaseStudyFormData,
  existingId?: string,
  linkedProjectIds?: string[]
): Promise<SaveCaseStudyResult> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  // Fetch existing record to preserve paths when editing
  let existingGalleryPaths: string[] = []
  let existingBeforeAfter: { beforeImage?: string | null; afterImage?: string | null } | null = null
  let existingCoverPath: string | null = null
  let existingPublishedAt: string | null = null
  if (existingId) {
    const { data: existing } = await supabase
      .from("case_studies")
      .select("gallery, before_after, cover_path, published_at")
      .eq("id", existingId)
      .eq("user_id", user.id)
      .single()
    if (existing) {
      existingGalleryPaths = existing.gallery || []
      existingBeforeAfter = existing.before_after || null
      existingCoverPath = existing.cover_path || null
      existingPublishedAt = existing.published_at ?? null
    }
  }

  if (formData.status === "published") {
    const issues = getPublishIssues(formData)
    if (issues.length > 0) {
      throw new Error(`Can't publish yet. Missing: ${issues.map((i) => i.message).join(", ")}`)
    }
  }

  const galleryPaths: string[] = [
    ...(formData.existingGallery || existingGalleryPaths),
    ...(formData.uploadedGalleryPaths || []).map((path) =>
      parseUploadedPath(path, mediaFolder.caseStudyAssets(formData.slug))
    ),
  ]

  let coverPath: string | null = existingCoverPath
  if (formData.clearCoverImage) coverPath = null
  if (formData.uploadedCoverPath) {
    coverPath = parseUploadedPath(formData.uploadedCoverPath, mediaFolder.caseStudyCover(formData.slug))
  }

  let beforeImage = existingBeforeAfter?.beforeImage || null
  let afterImage = existingBeforeAfter?.afterImage || null
  if (formData.clearBeforeImage) beforeImage = null
  if (formData.clearAfterImage) afterImage = null

  const beforeAfterFolder = mediaFolder.caseStudyBeforeAfter(formData.slug)
  if (formData.uploadedBeforeImagePath) {
    beforeImage = parseUploadedPath(formData.uploadedBeforeImagePath, beforeAfterFolder)
  }
  if (formData.uploadedAfterImagePath) {
    afterImage = parseUploadedPath(formData.uploadedAfterImagePath, beforeAfterFolder)
  }

  // The published date is set once, on first publish; later edits keep it.
  let publishedAt = existingPublishedAt
  if (publishedAt == null && formData.status === "published") {
    publishedAt = new Date().toISOString()
  }

  const payload = {
    user_id: user.id,
    project_id: linkedProjectIds && linkedProjectIds.length > 0 ? linkedProjectIds[0] : formData.projectId || null,
    title: formData.title,
    slug: formData.slug,
    content_md: formData.contentMd || "",
    before_after: { beforeImage, afterImage },
    featured: formData.featured,
    order: formData.order,
    tags: formData.tags || [],
    gallery: galleryPaths,
    status: formData.status ?? 'draft',
    summary: formData.summary || null,
    cover_path: coverPath,
    role: formData.role || null,
    timeline: formData.timeline || null,
    links: formData.links ?? [],
    stack: formData.stack ?? [],
    kind: formData.kind ?? "case_study",
    in_short: formData.inShort?.trim() || null,
    published_at: publishedAt,
  }

  let data
  let error

  if (existingId) {
    const result = await supabase
      .from("case_studies")
      .update(payload)
      .eq("id", existingId)
      .eq("user_id", user.id)
      .select()
      .single()
    data = result.data
    error = result.error
  } else {
    const result = await supabase
      .from("case_studies")
      .insert(payload)
      .select()
      .single()
    data = result.data
    error = result.error
  }

  if (error) throw new Error(`Failed to save case study: ${error.message}`)

  if (data.notion_page_id) {
    // Best effort: keep the Notion page's Status column in step, but never fail the save over it.
    try {
      const lastEdited = await syncWritingStatus(data.notion_page_id, data.status, data.notion_last_edited_at)
      if (lastEdited && lastEdited !== data.notion_last_edited_at) {
        await supabase.from("case_studies").update({ notion_last_edited_at: lastEdited }).eq("id", data.id).eq("user_id", user.id)
        data.notion_last_edited_at = lastEdited
      }
    } catch (notionError) {
      console.warn("[case-studies] couldn't update the Notion status:", notionError)
    }
  }

  // Before the portfolio is revalidated, so its pages are rebuilt pointing at the new card.
  const shareImageError = await refreshShareCard(supabase, data.id)

  revalidatePath("/protected/case-studies")
  revalidatePath("/protected/satahan")
  await requestPortfolioRevalidation()

  return { caseStudy: transformCaseStudy(data), shareImageError }
}

/** Draws every published entry's share card that is missing or out of date. */
export async function refreshShareImages(): Promise<ShareCardsRefresh> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const result = await refreshAllShareCards(supabase, user.id)
  revalidatePath("/protected/satahan")
  await requestPortfolioRevalidation()
  return result
}

export async function deleteCaseStudy(id: string): Promise<void> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  // Get slug to delete storage files
  const cs = await getCaseStudyById(id)
  if (cs) {
    for (const folder of [mediaFolder.caseStudyAssets(cs.slug), mediaFolder.caseStudyShare(cs.slug)]) {
      const { data: files } = await supabase.storage.from(MEDIA_BUCKET).list(folder)
      if (files?.length) {
        await supabase.storage.from(MEDIA_BUCKET).remove(files.map((f) => `${folder}/${f.name}`))
      }
    }
  }

  const { error } = await supabase
    .from("case_studies")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) throw new Error(`Failed to delete case study: ${error.message}`)

  revalidatePath("/protected/case-studies")
  revalidatePath("/protected/satahan")
  await requestPortfolioRevalidation()
}
