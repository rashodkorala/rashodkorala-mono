import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import PageShell from "@/src/components/page-shell";
import ContactContent from "@/src/components/contact/ContactContent";

const description = "Get in touch with Rashod Korala.";

export const metadata: Metadata = {
  title: "Contact",
  description,
  ...pageSeo({ path: "/contact", title: "Contact", description }),
};

export default function ContactPage() {
  return (
    <PageShell>
      <ContactContent />
    </PageShell>
  );
}
