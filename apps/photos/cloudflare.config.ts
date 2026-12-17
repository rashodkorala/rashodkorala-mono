import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "rashodkorala-photos",
    entrypoint: "vinext/server/fetch-handler",
    // Workers Logs: per-request CPU time, status, and console output (free up to 200k lines a day).
    observability: { enabled: true },
    domains: ["photos.rashodkorala.com"],
    compatibilityDate: "2026-12-05",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      // Pages and /img always have no file, so they reach the Worker. /_next/static must not be
      // excluded with "!": Cloudflare then answers for a missing file itself, with the one-year
      // cache header of a real one, and a browser that asked just after a deploy stays broken.
      // The Worker answers "never cache" instead. Listed here: files visitors must not read.
      runWorkerFirst: ["/_vinext/*", "/vinext-client-entry-manifest.json"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
  }),
});
