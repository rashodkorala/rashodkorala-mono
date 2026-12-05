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
import { MARK_ASPECT, markDataUri } from "../src/index.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const app = (name, ...path) => join(root, "apps", name, ...path);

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

/** A 1200x630 share card: the mark, a small label, the name, and a subtitle. */
function shareCard({ label, subtitle }) {
  const satoshi = readFileSync(app("portfolio", "assets/fonts/Satoshi-Light.ttf"));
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

const outputs = [];
for (const name of ["portfolio", "photos", "cms"]) {
  outputs.push([app(name, "app/icon.png"), icon(64)]);
  outputs.push([app(name, "app/apple-icon.png"), icon(180)]);
}
outputs.push([app("photos", "public/icon-192.png"), icon(192)]);
outputs.push([app("photos", "public/icon-512.png"), icon(512)]);
outputs.push([app("portfolio", "app/opengraph-image.png"), shareCard({ label: "Portfolio", subtitle: "Software Developer" })]);
outputs.push([app("photos", "app/opengraph-image.png"), shareCard({ label: "Photography", subtitle: "Architecture & artistic photography" })]);

for (const [path, image] of outputs) {
  writeFileSync(path, await image);
  console.log(`wrote ${path.slice(root.length + 1)}`);
}
