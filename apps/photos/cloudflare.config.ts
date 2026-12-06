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
      // "/*" keeps the prerendered cache files under /_vinext/static-cache private.
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
  }),
});
