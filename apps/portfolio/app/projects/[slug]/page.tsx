import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug } from "@/lib/supabase/projects";
import { mediaUrl, projectCaseStudies } from "@/lib/entries";
import ProjectPage from "@/src/components/projects/ProjectPage";
import PageShell from "@/src/components/page-shell";
import { pageSeo } from "@/lib/seo";

export const revalidate = 3600;

/** Without this, a page with a slug is rebuilt on every visit. Each one is built on its first visit and kept. */
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Not found" };

  const description = project.subtitle || project.short_description || `Explore ${project.title} by Rashod Korala.`;
  const image = project.cover_image ? mediaUrl(project.cover_image) : null;
  return {
    title: project.title,
    description,
    ...pageSeo({
      path: `/projects/${project.slug}`,
      title: project.title,
      description,
      images: image ? [{ url: image, alt: project.title }] : undefined,
    }),
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <PageShell>
      <ProjectPage
        project={project}
        caseStudies={projectCaseStudies(project.id, project.relatedCaseStudies ?? [])}
      />
    </PageShell>
  );
}
