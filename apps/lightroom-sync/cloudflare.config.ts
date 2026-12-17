import { bindings, defineConfig, defineWorker, exports, triggers } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

const name = "rashodkorala-lightroom-sync";

export default defineConfig({
  worker: defineWorker({
    name,
    entrypoint,
    observability: { enabled: true },
    compatibilityDate: "2026-12-05",
    domains: ["photo-files.rashodkorala.com"],
    workersDev: false,
    // Serves repeat photo requests without running the Worker or reading KV.
    cache: { enabled: true },
    triggers: [triggers.scheduled({ schedule: "0 * * * *" })],
    exports: {
      LightroomSync: exports.durableObject({ storage: "sqlite" }),
    },
    env: {
      SYNC: bindings.durableObject({ worker: name, exportName: "LightroomSync" }),
      // Public: holds only what the site shows. The Adobe sign-in stays in the Durable Object.
      PHOTOS: bindings.kv(),
      ALERT_EMAIL: bindings.sendEmail(),
      // A verified Email Routing destination.
      ALERT_RECIPIENT: bindings.secret(),
      LIGHTROOM_CLIENT_ID: bindings.secret(),
      LIGHTROOM_CLIENT_SECRET: bindings.secret(),
      // Shared with the CMS, whose Sync photos button sends it.
      LIGHTROOM_SYNC_SECRET: bindings.secret(),
    },
  }),
});
