import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import PageShell from "@/src/components/page-shell";
import { getAboutContent } from "@/lib/supabase/about";
import ContactContent from "@/src/components/contact/ContactContent";

// The links come from the CMS About page; saving it clears this page.
export const revalidate = 3600;

const description = "Get in touch with Rashod Korala.";

export const metadata: Metadata = {
  title: "Contact",
  description,
  ...pageSeo({ path: "/contact", title: "Contact", description }),
};

export default async function ContactPage() {
  const { links } = await getAboutContent();
  return (
    <PageShell>
      <ContactContent links={links} />
    </PageShell>
  );
}
