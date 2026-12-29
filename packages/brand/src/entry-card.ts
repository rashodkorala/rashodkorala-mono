/**
 * The 1200x630 card a Satahan entry shows when its link is shared. Drawn like the entry page:
 * Poppins title on the site's warm near-black, the kind and month in Satoshi, the R K. mark and
 * the සටහන් / Satahan wordmark. An entry with a picture gets it framed on the right, like the
 * portrait on the home page card; one without gets its summary under the title instead.
 *
 * The CMS draws it (satori, through next/og) when an entry is saved and stores the PNG in the
 * media bucket, so the portfolio Worker never renders it. Plain createElement keeps it loadable
 * from Node scripts as well as from the CMS.
 */
import { createElement as h, type ReactElement } from "react";
import { MARK_ASPECT, markDataUri } from "./index.ts";

export const ENTRY_CARD_WIDTH = 1200;
export const ENTRY_CARD_HEIGHT = 630;

/**
 * Part of every card's file name. Raise it after changing the layout below, then use
 * "Refresh share images" in the CMS so every published entry is drawn again.
 */
export const ENTRY_CARD_VERSION = 1;

/** The picture's frame. The CMS asks for a file at least twice this size, so it stays sharp. */
export const ENTRY_CARD_IMAGE = { width: 456, height: 486 } as const;

/** Font family names the card uses. The renderer must load these files under these names. */
export const ENTRY_CARD_FONTS = [
  { name: "Poppins", weight: 400, style: "normal", file: "@fontsource/poppins/files/poppins-latin-400-normal.woff" },
  { name: "Satoshi", weight: 300, style: "normal", file: "fonts/Satoshi-Light.ttf" },
  {
    name: "Cormorant Garamond",
    weight: 500,
    style: "italic",
    file: "@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff",
  },
  {
    name: "Noto Serif Sinhala",
    weight: 400,
    style: "normal",
    file: "@fontsource/noto-serif-sinhala/files/noto-serif-sinhala-sinhala-400-normal.woff",
  },
] as const;

export type EntryKind = "case_study" | "article" | "note";

export interface EntryCardContent {
  title: string;
  kind: EntryKind;
  /** ISO time of first publish; the card shows its month. */
  publishedAt: string;
  summary: string | null;
  /** A PNG or JPEG data: URI, or null for an entry without a picture. */
  image: string | null;
}

const KIND_LABEL: Record<EntryKind, string> = { case_study: "Case study", article: "Article", note: "Note" };

// The portfolio's dark theme.
const PAGE = "#151311";
const INK = "#ddd7cf";
const MUTED = "#a09891";
const FAINT = "#7a736d";
const PADDING = 72;

/** "Case study · Dec 2026", as the entry page's kicker reads. */
export function entryCardKicker(kind: EntryKind, publishedAt: string): string {
  const month = new Date(publishedAt).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  return `${KIND_LABEL[kind]} · ${month}`;
}

/** Steps the title down as it grows, so the longest titles still fit their lines. */
function titleSize(title: string, sizes: { short: number; medium: number; long: number }): number {
  if (title.length <= 34) return sizes.short;
  if (title.length <= 60) return sizes.medium;
  return sizes.long;
}

const mark = () => h("img", { src: markDataUri(INK), width: Math.round(24 * MARK_ASPECT), height: 24 });

const wordmark = (size: number) =>
  h(
    "div",
    { style: { display: "flex", alignItems: "center", fontSize: size, color: MUTED } },
    h("span", { style: { fontFamily: "Noto Serif Sinhala" } }, "සටහන්"),
    h("span", { style: { fontFamily: "Poppins", color: FAINT, margin: "0 0.3em" } }, "/"),
    h("span", { style: { fontFamily: "Poppins" } }, "Satahan")
  );

const kicker = (content: EntryCardContent) =>
  h(
    "div",
    {
      style: {
        display: "flex",
        fontFamily: "Satoshi",
        fontSize: 20,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color: FAINT,
      },
    },
    entryCardKicker(content.kind, content.publishedAt)
  );

const title = (text: string, fontSize: number, lines: number, marginTop: number) =>
  h(
    "div",
    {
      style: {
        display: "block",
        lineClamp: lines,
        fontFamily: "Poppins",
        fontSize,
        lineHeight: 1.1,
        letterSpacing: "-0.025em",
        color: INK,
        marginTop,
      },
    },
    text
  );

/** The title beside the framed picture. */
function withImage(content: EntryCardContent, image: string): ReactElement {
  return h(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        justifyContent: "space-between",
        background: PAGE,
        padding: PADDING,
      },
    },
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", justifyContent: "space-between", width: 540 } },
      mark(),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column" } },
        kicker(content),
        title(content.title, titleSize(content.title, { short: 60, medium: 50, long: 40 }), 4, 20)
      ),
      wordmark(22)
    ),
    h("img", {
      src: image,
      width: ENTRY_CARD_IMAGE.width,
      height: ENTRY_CARD_IMAGE.height,
      style: { objectFit: "cover" },
    })
  );
}

/** The title across the card, with the summary under it. */
function textOnly(content: EntryCardContent): ReactElement {
  return h(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: PAGE,
        padding: PADDING,
      },
    },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, mark(), wordmark(24)),
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", maxWidth: 1000 } },
      kicker(content),
      title(content.title, titleSize(content.title, { short: 76, medium: 64, long: 52 }), 3, 22),
      content.summary
        ? h(
            "div",
            {
              style: {
                display: "block",
                lineClamp: 2,
                fontFamily: "Cormorant Garamond",
                fontStyle: "italic",
                fontSize: 30,
                lineHeight: 1.3,
                color: MUTED,
                marginTop: 24,
                maxWidth: 900,
              },
            },
            content.summary
          )
        : null
    ),
    h(
      "div",
      { style: { display: "flex", fontFamily: "Satoshi", fontSize: 20, letterSpacing: "0.04em", color: MUTED } },
      "rashodkorala.com/satahan"
    )
  );
}

export function entryCard(content: EntryCardContent): ReactElement {
  return content.image ? withImage(content, content.image) : textOnly(content);
}
