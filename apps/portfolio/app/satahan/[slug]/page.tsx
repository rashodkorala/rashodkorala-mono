import type { Metadata } from "next";
import { cookies, draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { getAllCaseStudies, getCaseStudyBySlug } from "@/lib/supabase/case-studies";
import { getAboutContent } from "@/lib/supabase/about";
import { getAllProjects } from "@/lib/supabase/projects";
import { buildPreviewItem, buildSatahanItems, caseStudyCover, mediaUrl } from "@/lib/entries";
import { getPreviewCaseStudy, PREVIEW_TOKEN_COOKIE } from "@/lib/supabase/preview";
import { renderSatahan } from "@/lib/satahan-markdown";
import type { CaseStudy } from "@/lib/types";
import SatahanEntry from "@/src/components/satahan/SatahanEntry";
import PageShell from "@/src/components/page-shell";
import PreviewBanner from "@/src/components/satahan/PreviewBanner";
import { jsonLdHtml, pageSeo, personJsonLd, SITE_URL } from "@/lib/seo";
import { ENTRY_CARD_HEIGHT, ENTRY_CARD_WIDTH } from "@rashodkorala/brand/entry-card";

export const revalidate = 3600;

/** Without this, a page with a slug is rebuilt on every visit. Each one is built on its first visit and kept. */
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

async function getEntry(slug: string): Promise<CaseStudy | null> {
  const entry = await getCaseStudyBySlug(slug);
  if (!entry || (entry.status && entry.status !== "published")) return null;
  return entry;
}

/** In Draft Mode, the entry the CMS preview token opens, if it's the one being viewed. */
async function getPreviewEntry(slug: string): Promise<CaseStudy | null> {
  if (!(await draftMode()).isEnabled) return null;
  const token = (await cookies()).get(PREVIEW_TOKEN_COOKIE)?.value;
  const entry = token ? await getPreviewCaseStudy(token) : null;
  return entry?.slug === slug ? entry : null;
}

/**
 * The entry plus its place in the notebook (previous and next). In a CMS preview the
 * entry is read fresh in any status and shown where it will land once published; every other
 * entry shows its public version.
 */
async function getEntryInContext(slug: string) {
  const previewEntry = await getPreviewEntry(slug);
  const preview = !!previewEntry;
  const entry = previewEntry ?? (await getEntry(slug));
  if (!entry) return null;
  const [caseStudies, projects] = await Promise.all([getAllCaseStudies(), getAllProjects()]);
  const items = buildSatahanItems(caseStudies, projects); // newest first
  const index = items.findIndex((i) => i.slug === entry.slug);

  if (preview) {
    // Published entries keep their slot; a draft sits in front of the newest one.
    const live = index !== -1 && entry.status === "published";
    const item = buildPreviewItem(entry, projects);
    return {
      entry,
      item,
      previous: live ? items[index + 1] ?? null : items[0] ?? null,
      next: live ? items[index - 1] ?? null : null,
      preview: true as const,
    };
  }

  if (index === -1) return null;
  return {
    entry,
    item: items[index],
    previous: items[index + 1] ?? null,
    next: items[index - 1] ?? null,
    preview: false as const,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getEntryInContext(slug);
  if (!found) return { title: "Not found" };
  const { entry, item, preview } = found;

  const description = item.summary || undefined;
  return {
    title: entry.title,
    description,
    ...pageSeo({
      path: `/satahan/${entry.slug}`,
      title: entry.title,
      description,
      images: entryShareImage(entry),
      article: { publishedTime: entry.published_at, modifiedTime: entry.updated_at },
    }),
    ...(preview ? { robots: { index: false, follow: false } } : {}),
  };
}

/**
 * The entry's own share card, drawn by the CMS at the size link previews use. An entry without
 * one yet shares the site card (app/opengraph-image.png) instead of a raw cover, whose shape
 * and size would be left to each platform's crop.
 */
function entryShareImage(entry: CaseStudy) {
  const path = entry.share_image_path?.trim();
  if (!path) return undefined;
  return [{ url: mediaUrl(path), width: ENTRY_CARD_WIDTH, height: ENTRY_CARD_HEIGHT, type: "image/png", alt: entry.title }];
}

export default async function SatahanEntryPage({ params }: Props) {
  const { slug } = await params;
  const found = await getEntryInContext(slug);
  if (!found) notFound();
  const { entry, item, previous, next, preview } = found;

  const images = (entry.gallery ?? [])
    .filter((g): g is string => typeof g === "string" && !!g.trim())
    .map(mediaUrl)
    .slice(0, 4);

  const { links } = await getAboutContent();
  const cover = caseStudyCover(entry);
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: entry.title,
    ...(item.summary ? { description: item.summary } : {}),
    url: `${SITE_URL}/satahan/${entry.slug}`,
    mainEntityOfPage: `${SITE_URL}/satahan/${entry.slug}`,
    ...(cover ? { image: cover.src } : {}),
    ...(entry.published_at ? { datePublished: entry.published_at } : {}),
    dateModified: entry.updated_at,
    author: personJsonLd(links),
  };

  return (
    <PageShell>
      {!preview && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(articleJsonLd)} />}
      {preview && <PreviewBanner status={entry.status ?? "draft"} slug={entry.slug} />}
      <SatahanEntry
        item={item}
        html={renderSatahan(entry.content_md)}
        images={images}
        previous={previous}
        next={next}
      />
    </PageShell>
  );
}
