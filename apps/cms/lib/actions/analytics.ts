"use server"

import { createClient } from "@/lib/supabase/server"
import { isPostHogApiConfigured } from "@/lib/posthog/hogql-client"
import { fetchPostHogAnalyticsSummary } from "@/lib/posthog/posthog-dashboard-summary"
import type { AnalyticsSummary } from "@/lib/types/analytics"

export async function getAnalyticsSummary(
  startDate?: Date,
  endDate?: Date
): Promise<AnalyticsSummary> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Unauthorized")
  }

  if (!isPostHogApiConfigured()) {
    throw new Error(
      "PostHog is not configured: set POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID in apps/cms/.dev.vars"
    )
  }

  const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
  const end = endDate || new Date()

  return fetchPostHogAnalyticsSummary(start, end)
}
