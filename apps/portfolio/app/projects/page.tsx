import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import ProjectsPageContent from "@/src/components/projects/ProjectsPageContent";
import PageShell from "@/src/components/page-shell";
import { getAllProjects } from "@/lib/supabase/projects";
import { getAllCaseStudies } from "@/lib/supabase/case-studies";
import { buildProjectItems } from "@/lib/entries";

export const revalidate = 3600;

const description = "Projects by Rashod Korala.";

export const metadata: Metadata = {
  title: "Projects",
  description,
  ...pageSeo({ path: "/projects", title: "Projects", description }),
};

export default async function ProjectsPage() {
  // Do not catch Supabase errors and fall back to []: ISR would cache that empty
  // response as a successful render, so /projects could go blank after revalidation.
  const [projects, caseStudies] = await Promise.all([
    getAllProjects(),
    getAllCaseStudies(),
  ]);
  return (
    <PageShell>
      <ProjectsPageContent items={buildProjectItems(projects, caseStudies)} />
    </PageShell>
  );
}
