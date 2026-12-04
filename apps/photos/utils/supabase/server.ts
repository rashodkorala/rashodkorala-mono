import { createClient } from '@supabase/supabase-js'

/** Read-only client for public data. It sends no cookies, so it works anywhere on the server. */
export function createPublicClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { auth: { persistSession: false } }
    )
}
