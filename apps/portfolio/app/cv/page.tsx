import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import CvPage from "@/src/components/cv/CvPage";

// Edited in the CMS; saving there clears this page.
export const revalidate = 3600;

const description =
  "CV of Rashod Korala, a software developer in St. John's who takes products from early ideas to production across web, mobile and connected devices.";

export const metadata: Metadata = {
  title: "CV",
  description,
  ...pageSeo({ path: "/cv", title: "CV", description }),
};

export default function CvOverviewPage() {
  return <CvPage view="overview" />;
}
