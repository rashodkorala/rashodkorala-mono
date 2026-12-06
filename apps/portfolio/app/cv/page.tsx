import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import PageShell from "@/src/components/page-shell";
import CVContent from "@/src/components/cv/CVContent";

const description = "CV of Rashod Korala, a full-stack engineer across firmware, iOS, and cloud.";

export const metadata: Metadata = {
  title: "CV",
  description,
  ...pageSeo({ path: "/cv", title: "CV", description }),
};

export default function CVPage() {
  return (
    <PageShell>
      <CVContent />
    </PageShell>
  );
}
