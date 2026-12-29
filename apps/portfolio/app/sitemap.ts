import { MetadataRoute } from "next"
import { getAllProjects } from "@/lib/supabase/projects"
import { getAllCaseStudies } from "@/lib/supabase/case-studies"
import { buildSatahanItems, buildProjectItems } from "@/lib/entries"
import { SITE_URL } from "@/lib/seo"

const BASE_URL = SITE_URL

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/projects`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/satahan`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/cv`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/cv/full`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/privacy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ]

  // Throws when Supabase cannot be read: a sitemap without the projects would be cached as a good one.
  const [projects, caseStudies] = await Promise.all([getAllProjects(), getAllCaseStudies()])

  const projectRoutes: MetadataRoute.Sitemap = buildProjectItems(projects, caseStudies).map((item) => ({
    url: `${BASE_URL}/projects/${item.slug}`,
    lastModified: new Date(item.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
  }))

  const satahanRoutes: MetadataRoute.Sitemap = buildSatahanItems(caseStudies, projects).map((item) => ({
    url: `${BASE_URL}/satahan/${item.slug}`,
    lastModified: new Date(item.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
  }))

  return [...staticRoutes, ...projectRoutes, ...satahanRoutes]
}
