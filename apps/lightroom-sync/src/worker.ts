import { DurableObject, cache } from "cloudflare:workers";
import { AdobeSignInError, renewSession, sessionSchema, type Session } from "./adobe-auth.ts";
import { createLightroomClient } from "./lightroom.ts";
import { CATEGORIES } from "./photo.ts";
import { servePublicFile } from "./public-files.ts";
import { createPhotoStore } from "./store.ts";
import { isAccessLost, syncPass, type PassResult } from "./sync.ts";
import { watermarkPng } from "./watermark-image.ts";
import { createWatermark } from "./watermark.ts";

const ALBUM = "Website";
const ALERT_SENDER = "lightroom-sync@rashodkorala.com";
const RENEW_BEFORE_EXPIRY_MS = 5 * 60 * 1000;
/** 300 photos. A larger change finishes on the next run. */
const MAX_PASSES = 50;

type PassOutcome = { ok: true; result: PassResult } | { ok: false; accessLost: boolean; error: string };

export type SyncOutcome =
  | { ok: true; added: number; updated: number; removed: number; failed: number; remaining: number }
  | { ok: false; accessLost: boolean; error: string };

interface FinishedSync {
  /** Epoch milliseconds. */
  finishedAt: number;
  outcome: SyncOutcome;
}

/**
 * The only owner of the Adobe sign-in. There is one instance, so two syncs can never renew the
 * sign-in or rewrite the photo list at the same time.
 */
export class LightroomSync extends DurableObject<Env> {
  #lastTask: Promise<unknown> = Promise.resolve();

  /** Waits for a running pass, which could otherwise save its renewed sign-in over this newer one. */
  saveSession(session: Session): Promise<void> {
    return this.#inTurn(async () => {
      await this.ctx.storage.put("session", session);
      await this.ctx.storage.delete("alerted");
    });
  }

  /** Each call is its own Cloudflare invocation, so each gets a fresh allowance of outside requests. */
  runPass(skip: string[]): Promise<PassOutcome> {
    return this.#inTurn(() => this.#pass(skip));
  }

  #inTurn<T>(task: () => Promise<T>): Promise<T> {
    const result = this.#lastTask.then(task);
    // A failed task must not stop the ones after it; its own caller still gets the error.
    this.#lastTask = result.catch(() => {});
    return result;
  }

  async saveLastSync(outcome: SyncOutcome): Promise<void> {
    await this.ctx.storage.put<FinishedSync>("lastSync", { finishedAt: Date.now(), outcome });
  }

  async lastSync(): Promise<FinishedSync | null> {
    return (await this.ctx.storage.get<FinishedSync>("lastSync")) ?? null;
  }

  /** Emails once per outage, not once per hour. */
  async alertOnce(reason: string): Promise<void> {
    if (await this.ctx.storage.get<boolean>("alerted")) return;
    await this.env.ALERT_EMAIL.send({
      from: ALERT_SENDER,
      to: this.env.ALERT_RECIPIENT,
      subject: "Lightroom sync needs you to sign in to Adobe",
      text: [
        "The photo sync can no longer read your Lightroom album.",
        "Photos already on your site keep loading, but changes in Lightroom will not appear.",
        "",
        `Reason: ${reason}`,
        "",
        "To fix it, run this on your Mac:",
        "pnpm --filter @rashodkorala/lightroom-sync connect",
      ].join("\n"),
    });
    await this.ctx.storage.put("alerted", true);
  }

  /** Never rejects: an error loses its class on the way out of a Durable Object. */
  async #pass(skip: string[]): Promise<PassOutcome> {
    try {
      const lightroom = createLightroomClient(this.env.LIGHTROOM_CLIENT_ID, await this.#accessToken());
      const store = createPhotoStore(this.env.PHOTOS, this.ctx.storage);
      const watermark = createWatermark(this.env.IMAGES, watermarkPng());
      const result = await syncPass(lightroom, store, watermark, ALBUM, new Set(skip));
      await this.ctx.storage.delete("alerted");
      return { ok: true, result };
    } catch (error) {
      return {
        ok: false,
        accessLost: error instanceof AdobeSignInError || isAccessLost(error),
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async #accessToken(): Promise<string> {
    const session = await this.ctx.storage.get<Session>("session");
    if (!session) throw new AdobeSignInError("The sync is not signed in to Adobe yet");
    if (session.accessTokenExpiresAt - Date.now() > RENEW_BEFORE_EXPIRY_MS) return session.accessToken;
    if (!session.refreshToken) throw new AdobeSignInError("The Adobe sign-in expired and cannot renew itself");
    const renewed = await renewSession(
      { clientId: this.env.LIGHTROOM_CLIENT_ID, clientSecret: this.env.LIGHTROOM_CLIENT_SECRET },
      session.refreshToken,
    );
    await this.ctx.storage.put("session", renewed);
    return renewed.accessToken;
  }
}

async function runSync(sync: DurableObjectStub<LightroomSync>): Promise<SyncOutcome> {
  let deletedFiles = 0;
  const outcome = await runPasses(sync, (count) => (deletedFiles += count));
  if (deletedFiles > 0) {
    // Only this entrypoint can clear the cache it fills; the Durable Object has its own.
    const purge = await cache.purge({ purgeEverything: true });
    if (!purge.success) console.error("Could not clear the photo cache:", purge.errors);
  }
  await sync.saveLastSync(outcome);
  return outcome;
}

async function runPasses(
  sync: DurableObjectStub<LightroomSync>,
  onDeleted: (files: number) => void,
): Promise<SyncOutcome> {
  const added = new Set<string>();
  const updated = new Set<string>();
  const removed = new Set<string>();
  const failed = new Set<string>();
  let remaining = 0;
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    const outcome = await sync.runPass([...failed]);
    if (!outcome.ok) return outcome;
    onDeleted(outcome.result.deletedFiles);
    for (const id of outcome.result.added) added.add(id);
    for (const id of outcome.result.updated) updated.add(id);
    for (const id of outcome.result.removed) removed.add(id);
    for (const id of outcome.result.failed) failed.add(id);
    remaining = outcome.result.remaining;
    if (remaining === 0) break;
  }
  return {
    ok: true,
    added: added.size,
    updated: updated.size,
    removed: removed.size,
    failed: failed.size,
    remaining,
  };
}

/** Answers that depend on the secret must never be cached. */
const PRIVATE = { "Cache-Control": "no-store" };

async function isAuthorized(request: Request, secret: string): Promise<boolean> {
  if (!secret) return false;
  const digest = (text: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const [given, expected] = await Promise.all([
    digest(request.headers.get("Authorization") ?? ""),
    digest(`Bearer ${secret}`),
  ]);
  return crypto.subtle.timingSafeEqual(given, expected);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" || request.method === "HEAD") {
      const file = await servePublicFile(pathname, env.PHOTOS);
      if (file) return file;
    }
    if (!(await isAuthorized(request, env.LIGHTROOM_SYNC_SECRET))) {
      return Response.json({ error: "Unauthorized" }, { status: 401, headers: PRIVATE });
    }
    const sync = env.SYNC.getByName("main");
    switch (`${request.method} ${pathname}`) {
      // Lets the sign-in command check the address and secret before it opens Adobe.
      case "GET /":
        return new Response(null, { status: 204, headers: PRIVATE });
      case "GET /status":
        return Response.json({ lastSync: await sync.lastSync(), categoryKeywords: CATEGORIES }, { headers: PRIVATE });
      case "POST /sync":
        return Response.json(await runSync(sync));
      case "PUT /session": {
        const session = sessionSchema.safeParse(await request.json().catch(() => null));
        if (!session.success) return Response.json({ error: "Not an Adobe sign-in" }, { status: 400 });
        await sync.saveSession(session.data);
        return new Response(null, { status: 204 });
      }
      default:
        return Response.json({ error: "Not found" }, { status: 404, headers: PRIVATE });
    }
  },

  async scheduled(_controller, env) {
    const sync = env.SYNC.getByName("main");
    const outcome = await runSync(sync);
    if (!outcome.ok && outcome.accessLost) await sync.alertOnce(outcome.error);
    // Throwing marks the hourly run as failed in Cloudflare's dashboard.
    if (!outcome.ok) throw new Error(outcome.error);
    console.log("Synced", outcome);
  },
} satisfies ExportedHandler<Env>;
