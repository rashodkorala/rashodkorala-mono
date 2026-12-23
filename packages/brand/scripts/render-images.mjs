/**
 * Renders the brand images every app ships as static files: favicons, Apple touch
 * icons, the photos web-app icons, and each site's Open Graph card.
 *
 * They never change between deploys, so they are files instead of next/og routes:
 * a route would draw them with satori + resvg on every request, which costs
 * 100-600 ms of Worker CPU against a 10 ms free-plan limit.
 *
 * Run after changing the mark or the card: pnpm images (from the repo root).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { MARK_ASPECT, markDataUri } from "../src/index.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const app = (name, ...path) => join(root, "apps", name, ...path);
const fontsource = (file) => readFileSync(join(root, "packages/brand/node_modules/@fontsource/poppins/files", file));

async function png(element, width, height, fonts = []) {
  const svg = await satori(element, { width, height, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
}

/** A square app icon: the white R K. mark centred on near-black. */
function icon(size) {
  const markWidth = Math.round(size * 0.76);
  return png(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#141414",
          borderRadius: Math.round(size * 0.18),
        },
      },
      h("img", { src: markDataUri("#ffffff"), width: markWidth, height: Math.round(markWidth / MARK_ASPECT) })
    ),
    size,
    size
  );
}

/** The photos site's 1200x630 share card: the mark, a small label, the name, and a subtitle. */
function shareCard({ label, subtitle }) {
  const satoshi = readFileSync(join(root, "packages/brand/fonts/Satoshi-Light.ttf"));
  return png(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "flex-end",
          backgroundColor: "#000",
          padding: "80px",
          fontFamily: '"Satoshi", sans-serif',
          position: "relative",
        },
      },
      h("img", {
        src: markDataUri("#ffffff"),
        width: Math.round(44 * MARK_ASPECT),
        height: 44,
        style: { position: "absolute", top: 80, left: 80 },
      }),
      h(
        "p",
        {
          style: {
            fontSize: 14,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.4)",
            margin: 0,
            marginBottom: 16,
          },
        },
        label
      ),
      h("h1", { style: { fontSize: 72, fontWeight: 300, color: "#fff", margin: 0, lineHeight: 1.1 } }, "Rashod Korala"),
      h(
        "p",
        { style: { fontSize: 28, fontWeight: 300, color: "rgba(255,255,255,0.5)", margin: 0, marginTop: 16 } },
        subtitle
      ),
      h("div", {
        style: { position: "absolute", top: 80, right: 80, width: 48, height: 4, backgroundColor: "#ea580c" },
      })
    ),
    1200,
    630,
    [{ name: "Satoshi", data: satoshi, style: "normal", weight: 300 }]
  );
}

/**
 * The portfolio's 1200x630 share card, drawn like the home page: the name in Poppins on
 * its warm near-black, a line in Satoshi, and the grayscale portrait on the right.
 */
async function portfolioCard() {
  const ink = "#ddd7cf";
  const muted = "#a09891";
  const photo = { width: 372, height: 486 };
  const portrait = await sharp(app("portfolio", "public/about.jpg"))
    .resize(photo.width * 2, photo.height * 2, { fit: "cover", position: "north" })
    .grayscale()
    .jpeg({ quality: 86 })
    .toBuffer();
  return png(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          backgroundColor: "#151311",
          padding: 72,
        },
      },
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", justifyContent: "space-between" } },
        h("img", { src: markDataUri(ink), width: Math.round(24 * MARK_ASPECT), height: 24 }),
        h(
          "div",
          { style: { display: "flex", flexDirection: "column" } },
          h(
            "div",
            {
              style: {
                display: "flex",
                flexDirection: "column",
                fontFamily: "Poppins",
                fontSize: 132,
                lineHeight: 0.92,
                letterSpacing: "-0.03em",
                color: ink,
                marginLeft: -10,
              },
            },
            h("span", null, "Rashod"),
            h("span", null, "Korala")
          ),
          h(
            "p",
            { style: { fontFamily: "Satoshi", fontSize: 28, color: muted, margin: 0, marginTop: 34 } },
            "Software engineer in St. John\u2019s, Newfoundland"
          )
        ),
        h(
          "p",
          { style: { fontFamily: "Satoshi", fontSize: 20, letterSpacing: "0.04em", color: muted, margin: 0 } },
          "rashodkorala.com"
        )
      ),
      h("img", {
        src: `data:image/jpeg;base64,${portrait.toString("base64")}`,
        width: photo.width,
        height: photo.height,
      })
    ),
    1200,
    630,
    [
      { name: "Poppins", data: fontsource("poppins-latin-400-normal.woff"), style: "normal", weight: 400 },
      {
        name: "Satoshi",
        data: readFileSync(join(root, "packages/brand/fonts/Satoshi-Light.ttf")),
        style: "normal",
        weight: 300,
      },
    ]
  );
}

/**
 * The name the Lightroom sync draws on every photo, twice the size it needs on the largest one.
 * The soft shadow keeps it readable on white, and the empty border is trimmed off.
 */
async function photoWatermark() {
  const image = await png(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Satoshi",
          fontSize: 100,
          letterSpacing: "0.03em",
          color: "rgba(255, 255, 255, 0.9)",
          textShadow: "0 0 4px rgba(0, 0, 0, 0.6), 0 0 14px rgba(0, 0, 0, 0.6)",
        },
      },
      "© Rashod Korala"
    ),
    1100,
    220,
    [{ name: "Satoshi", data: readFileSync(join(root, "packages/brand/fonts/Satoshi-Light.ttf")), style: "normal", weight: 300 }]
  );
  // The threshold drops the shadow's faintest edge, which would otherwise count as part of the name.
  return sharp(image).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 40 }).png().toBuffer();
}

const outputs = [];
for (const name of ["portfolio", "photos", "cms"]) {
  outputs.push([app(name, "app/icon.png"), icon(64)]);
  outputs.push([app(name, "app/apple-icon.png"), icon(180)]);
}
outputs.push([app("photos", "public/icon-192.png"), icon(192)]);
outputs.push([app("photos", "public/icon-512.png"), icon(512)]);
outputs.push([app("portfolio", "app/opengraph-image.png"), portfolioCard()]);
outputs.push([app("photos", "app/opengraph-image.png"), shareCard({ label: "Photography", subtitle: "Architecture & artistic photography" })]);

outputs.push([app("lightroom-sync", "src/watermark.png"), photoWatermark()]);

for (const [path, image] of outputs) {
  writeFileSync(path, await image);
  console.log(`wrote ${path.slice(root.length + 1)}`);
}
