import { bindings, defineConfig, defineWorker } from "cf/config";

// The CMS is never deployed: it runs locally (pnpm dev:cms) against the production
// Supabase project. This config only drives the local workerd runtime.
export default defineConfig({
  worker: defineWorker({
    name: "rashodkorala-cms",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-05",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
