import { createClient } from "@supabase/supabase-js"

export interface AboutContent {
  displayName: string | null
  bioMd: string
  avatarUrl: string | null
}

/**
 * Home / about copy. The home page caches it like any ISR page; the CMS's
 * About save calls /api/revalidate, which clears the cached page.
 */
export async function getAboutContent(): Promise<AboutContent | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error } = await supabase
    .from("about_profiles")
    .select("display_name, bio_md, avatar_url")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !data) {
    if (error) console.error("Error fetching about profile:", error)
    return null
  }

  return {
    displayName: data.display_name,
    bioMd: data.bio_md || "",
    avatarUrl: data.avatar_url,
  }
}
