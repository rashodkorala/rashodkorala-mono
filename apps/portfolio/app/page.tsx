import type { Metadata } from "next";
import type { SiteLink } from "@rashodkorala/site-content/links";
import HomeHero from "@/src/components/home-hero";
import { getAboutContent } from "@/lib/supabase/about";
import { jsonLdHtml, pageSeo, personJsonLd, personRef, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

// Cached like the other pages; saving the About profile in the CMS calls
// /api/revalidate, which clears every page, so edits still show at once.
export const revalidate = 3600;

export const metadata: Metadata = {
  // absolute: the layout's "%s | Rashod Korala" template does not reach the page that sits
  // next to it, and this is the title a search for the name shows.
  title: { absolute: "Rashod Korala" },
  description: SITE_DESCRIPTION,
  ...pageSeo({ path: "/", title: SITE_NAME, description: SITE_DESCRIPTION }),
};

const homeJsonLd = (links: SiteLink[]) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      publisher: personRef,
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profile`,
      url: SITE_URL,
      name: SITE_NAME,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: personJsonLd(links),
    },
  ],
});

export default async function Index() {
  const about = await getAboutContent();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(homeJsonLd(about.links))} />
      <HomeHero
        imageSrc={about.avatarUrl || "/about.jpg"}
        displayName={about.displayName}
        bio={about.bioMd}
      />
    </>
  );
}
