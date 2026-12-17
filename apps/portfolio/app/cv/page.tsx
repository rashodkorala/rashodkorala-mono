import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import PageShell from "@/src/components/page-shell";
import { getAboutContent } from "@/lib/supabase/about";
import { getCv } from "@/lib/supabase/cv";
import CVContent from "@/src/components/cv/CVContent";

// Edited in the CMS; saving there clears this page.
export const revalidate = 3600;

const description = "CV of Rashod Korala, a full-stack engineer across firmware, iOS, and cloud.";

export const metadata: Metadata = {
  title: "CV",
  description,
  ...pageSeo({ path: "/cv", title: "CV", description }),
};

export default async function CVPage() {
  const [cv, { links }] = await Promise.all([getCv(), getAboutContent()]);
  return (
    <PageShell>
      <CVContent cv={cv} links={links.filter((link) => link.onCv)} />
    </PageShell>
  );
}
