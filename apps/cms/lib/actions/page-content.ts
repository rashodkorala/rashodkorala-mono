"use server"

import { revalidatePath } from "next/cache"
import { cvSchema, type Cv } from "@rashodkorala/site-content/cv"
import { photosAboutSchema, type PhotosAbout } from "@rashodkorala/site-content/photos-about"
import { requestPortfolioRevalidation } from "@/lib/revalidate-portfolio"
import { createClient } from "@/lib/supabase/server"
import { validateContent } from "@/lib/validate-content"

async function ownerClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")
  return supabase
}

async function readPage(page: "cv" | "photos-about"): Promise<unknown> {
  const supabase = await ownerClient()
  const { data, error } = await supabase.from("page_content").select("content").eq("page", page).single()
  if (error) throw new Error(`Failed to read the page: ${error.message}`)
  return data.content
}

async function writePage(page: "cv" | "photos-about", content: Cv | PhotosAbout): Promise<void> {
  const supabase = await ownerClient()
  // `single` fails when the row policies let nothing through, so a blocked save is never reported as saved.
  const { error } = await supabase.from("page_content").update({ content }).eq("page", page).select("page").single()
  if (error) throw new Error(`Failed to save the page: ${error.message}`)
  revalidatePath(`/protected/${page}`)
}

export async function getCv(): Promise<Cv> {
  return validateContent(cvSchema, await readPage("cv"))
}

export async function saveCv(cv: Cv): Promise<void> {
  await writePage("cv", validateContent(cvSchema, cv))
  await requestPortfolioRevalidation()
}

export async function getPhotosAbout(): Promise<PhotosAbout> {
  return validateContent(photosAboutSchema, await readPage("photos-about"))
}

/** The photo site reads this text in the browser, so there is nothing to clear there. */
export async function savePhotosAbout(text: PhotosAbout): Promise<void> {
  await writePage("photos-about", validateContent(photosAboutSchema, text))
}
