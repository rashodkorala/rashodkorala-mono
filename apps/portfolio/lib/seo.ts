import type { Metadata } from "next";
import type { SiteLink } from "@rashodkorala/site-content/links";

export const SITE_URL = "https://www.rashodkorala.com";
export const SITE_NAME = "Rashod Korala";
export const SITE_DESCRIPTION =
  "Rashod Korala is a software engineer, entrepreneur, and photographer in St. John's, Newfoundland.";

const PHOTOS_URL = "https://photos.rashodkorala.com";
const PERSON_ID = `${SITE_URL}/#person`;
/** Points at the person described in full by `personJsonLd` on the same page. */
export const personRef = { "@id": PERSON_ID };

type ShareImage = { url: string; alt?: string };

type PageSeo = {
  /** Site path, e.g. "/projects". Becomes the canonical URL and og:url. */
  path: string;
  /** Title for link previews, without the " | Rashod Korala" suffix. */
  title: string;
  description?: string;
  /** Without images, app/opengraph-image.png fills in. */
  images?: ShareImage[];
  article?: { publishedTime?: string | null; modifiedTime?: string | null };
};

/**
 * Canonical, Open Graph, and X tags for one page. A page's openGraph and twitter replace
 * the root layout's whole objects, so every tag a link preview reads is set here.
 */
export function pageSeo({ path, title, description, images, article }: PageSeo): Metadata {
  const shared = {
    url: path,
    siteName: SITE_NAME,
    locale: "en_US",
    title,
    description,
    ...(images?.length ? { images } : {}),
  };
  return {
    alternates: { canonical: path },
    openGraph: article
      ? {
          ...shared,
          type: "article",
          authors: [SITE_NAME],
          ...(article.publishedTime ? { publishedTime: article.publishedTime } : {}),
          ...(article.modifiedTime ? { modifiedTime: article.modifiedTime } : {}),
        }
      : { ...shared, type: "website" },
    twitter: {
      card: "summary_large_image",
      creator: "@rashodkorala",
      title,
      description,
      ...(images?.length ? { images } : {}),
    },
  };
}

/** Renders schema.org JSON-LD. `<` is escaped so text from the CMS cannot end the script. */
export function jsonLdHtml(data: object): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

/** schema.org `sameAs` ties the profiles that are also Rashod to this site. */
export const personJsonLd = (links: SiteLink[]) => ({
  "@type": "Person",
  "@id": PERSON_ID,
  name: SITE_NAME,
  givenName: "Rashod",
  familyName: "Korala",
  url: SITE_URL,
  image: `${SITE_URL}/about.jpg`,
  jobTitle: "Software Engineer",
  email: "mailto:hello@rashodkorala.com",
  address: {
    "@type": "PostalAddress",
    addressLocality: "St. John's",
    addressRegion: "NL",
    addressCountry: "CA",
  },
  sameAs: [...links.filter((link) => link.group === "social").map((link) => link.url), PHOTOS_URL],
});
