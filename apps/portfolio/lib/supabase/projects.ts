import { cache } from 'react';
import { supabase } from '../supabase';
import type { Project } from '../types';

/**
 * In the order set in the CMS. Projects not placed yet come first, newest first.
 *
 * Pages keep their finished HTML, so this runs only when one is rebuilt, and `cache` shares the
 * answer within that render. Don't store it with `unstable_cache`: see `/api/revalidate`.
 */
export const getAllProjects = cache(async (): Promise<Project[]> => {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('status', 'published')
    .order('position', { ascending: true, nullsFirst: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching projects:', error);
    throw error;
  }

  return (data || []) as Project[];
});

/** Null when there is no such published project. Throws when it cannot be read, so a page is never cached as missing. */
export const getProjectBySlug = cache(async (slug: string): Promise<Project | null> => {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error('Error fetching project:', error);
    throw error;
  }

  if (!data) return null;

  const { data: caseStudies, error: caseStudiesError } = await supabase
    .from('case_studies')
    // Full rows: the primary case study is rendered as the project's story.
    .select('*')
    .eq('status', 'published')
    .eq('project_id', data.id)
    .order('featured', { ascending: false })
    .order('order', { ascending: true });

  if (caseStudiesError) {
    console.error('Error fetching the case studies of a project:', caseStudiesError);
    throw caseStudiesError;
  }

  return { ...data, relatedCaseStudies: caseStudies || [] } as Project;
});
