import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import CvPage from "@/src/components/cv/CvPage";

// Edited in the CMS; saving there clears this page.
export const revalidate = 3600;

const description =
  "The full CV of Rashod Korala: every role and project in detail, technical skills, education and certifications.";

export const metadata: Metadata = {
  title: "Full CV",
  description,
  ...pageSeo({ path: "/cv/full", title: "Full CV", description }),
};

export default function CvFullPage() {
  return <CvPage view="full" />;
}
