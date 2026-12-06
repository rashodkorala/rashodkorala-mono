import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersCacheConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersCacheConfig();

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "rashodkorala-portfolio",
    entrypoint: "vinext/server/fetch-handler",
    // Workers Logs: per-request CPU time, status, and console output (free up to 200k lines a day).
    observability: { enabled: true },
    // The apex (rashodkorala.com) is a zone redirect rule to www, not a Worker route.
    domains: ["www.rashodkorala.com"],
    compatibilityDate: "2026-12-05",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv(),
      // Shared with the CMS, which POSTs it to /api/revalidate after a publish.
      PORTFOLIO_REVALIDATE_SECRET: bindings.secret(),
    },
  }),
});
