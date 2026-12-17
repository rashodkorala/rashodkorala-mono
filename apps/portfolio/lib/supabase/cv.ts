import { cvSchema, type Cv } from "@rashodkorala/site-content/cv"
import { supabase } from "../supabase"

/** The CV as saved in the CMS. Throws when it cannot be read, so ISR never caches a broken page. */
export async function getCv(): Promise<Cv> {
  const { data, error } = await supabase.from("page_content").select("content").eq("page", "cv").single()
  if (error) throw new Error(`Could not read the CV: ${error.message}`)
  return cvSchema.parse(data.content)
}
