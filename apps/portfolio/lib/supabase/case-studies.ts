import { cache } from "react";
import { supabase } from "../supabase";
import type { CaseStudy } from "../types";

export const getAllCaseStudies = cache(async (): Promise<CaseStudy[]> => {
  const { data, error } = await supabase
    .from("case_studies")
    .select("*")
    .eq("status", "published")
    .order("order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching case studies:", error);
    throw error;
  }

  return (data || []) as CaseStudy[];
});

/** Null when there is no such entry. Throws when it cannot be read, so a page is never cached as missing. */
export const getCaseStudyBySlug = cache(async (slug: string): Promise<CaseStudy | null> => {
  const { data, error } = await supabase
    .from("case_studies")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error("Error fetching case study:", error);
    throw error;
  }

  if (!data) return null;

  if (!data.project_id) return { ...data, relatedProjects: [] } as CaseStudy;

  const { data: projects, error: projectsError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", data.project_id);

  if (projectsError) {
    console.error("Error fetching the project of a case study:", projectsError);
    throw projectsError;
  }

  return { ...data, relatedProjects: projects } as CaseStudy;
});
