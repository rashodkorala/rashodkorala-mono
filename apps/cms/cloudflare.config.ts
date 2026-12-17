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
      // Local dev passes a value from .dev.vars into process.env only when it is
      // declared here, so every value the CMS reads at runtime is listed.
      // POSTHOG_API_HOST is left out: it is an optional override, and a declared
      // secret without a value prints a warning on every start.
      NOTION_API_KEY: bindings.secret(),
      NOTION_WRITINGS_DATABASE_ID: bindings.secret(),
      LIGHTROOM_SYNC_URL: bindings.secret(),
      LIGHTROOM_SYNC_SECRET: bindings.secret(),
      POSTHOG_PERSONAL_API_KEY: bindings.secret(),
      POSTHOG_PROJECT_ID: bindings.secret(),
      PORTFOLIO_REVALIDATE_URL: bindings.secret(),
      PORTFOLIO_REVALIDATE_SECRET: bindings.secret(),
      PORTFOLIO_URL: bindings.secret(),
    },
  }),
});
