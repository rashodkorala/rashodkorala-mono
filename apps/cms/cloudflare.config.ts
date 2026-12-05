import { bindings, defineConfig, defineWorker } from "cf/config";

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
      // Runtime configuration. Notion, PostHog, and the portfolio hooks are optional:
      // each feature hides or skips itself when its values are missing.
      OPENAI_API_KEY: bindings.secret(),
      NOTION_API_KEY: bindings.secret(),
      NOTION_WRITINGS_DATABASE_ID: bindings.secret(),
      POSTHOG_PERSONAL_API_KEY: bindings.secret(),
      POSTHOG_PROJECT_ID: bindings.secret(),
      POSTHOG_API_HOST: bindings.secret(),
      PORTFOLIO_REVALIDATE_URL: bindings.secret(),
      PORTFOLIO_REVALIDATE_SECRET: bindings.secret(),
      PORTFOLIO_URL: bindings.secret(),
    },
  }),
});
