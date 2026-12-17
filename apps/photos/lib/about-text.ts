import { photosAboutSchema, type PhotosAbout } from "@rashodkorala/site-content/photos-about";

/** The About page's words, as last saved in the CMS. Throws when they cannot be read. */
export async function fetchAboutText(signal?: AbortSignal): Promise<PhotosAbout> {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !publishableKey) {
        throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
    }
    const response = await fetch(`${supabaseUrl}/rest/v1/page_content?page=eq.photos-about&select=content`, {
        headers: { apikey: publishableKey },
        signal,
    });
    if (!response.ok) throw new Error(`The About text answered ${response.status}`);
    const [row] = (await response.json()) as { content: unknown }[];
    return photosAboutSchema.parse(row?.content);
}
