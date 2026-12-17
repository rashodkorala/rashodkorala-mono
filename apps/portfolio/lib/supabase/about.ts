import { cache } from "react"
import { siteLinksSchema, type SiteLink } from "@rashodkorala/site-content/links"
import { supabase } from "../supabase"

export interface AboutContent {
  displayName: string | null
  bioMd: string
  avatarUrl: string | null
  links: SiteLink[]
}

/**
 * The CMS About page: the home page's copy, and the links used across the site. Throws when it
 * cannot be read, because ISR would cache a page without it as a good one. Pages cache the
 * result; saving in the CMS calls /api/revalidate, which clears them.
 */
export const getAboutContent = cache(async (): Promise<AboutContent> => {
  const { data, error } = await supabase
    .from("about_profiles")
    .select("display_name, bio_md, avatar_url, social_links")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single()
  if (error) throw new Error(`Could not read the About profile: ${error.message}`)

  return {
    displayName: data.display_name,
    bioMd: data.bio_md || "",
    avatarUrl: data.avatar_url,
    links: siteLinksSchema.parse(data.social_links ?? []),
  }
})
