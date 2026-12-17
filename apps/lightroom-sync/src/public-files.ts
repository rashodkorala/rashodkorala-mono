import { LIST_PATH } from "./store.ts";

const PHOTO_PATH = /^photos\/[^/]+\/[0-9A-Za-z]+\/\d+\.jpg$/;

/**
 * Answers a request for the photo list or a photo, or returns null for any other path.
 * Cloudflare caches the answers, so most visits read nothing from storage. The sync clears that
 * cache when it deletes a photo. The one-day limit covers a copy cached just after that.
 */
export async function servePublicFile(
  pathname: string,
  files: { get(key: string, type: "stream"): Promise<ReadableStream | null> },
): Promise<Response | null> {
  const key = pathname.slice(1);
  const isList = key === LIST_PATH;
  if (!isList && !PHOTO_PATH.test(key)) return null;

  // The gallery is on another subdomain, so it may only read the list with this header.
  const headers = { "Access-Control-Allow-Origin": "*" };
  const body = await files.get(key, "stream");
  if (!body) {
    return Response.json({ error: "Not found" }, { status: 404, headers: { ...headers, "Cache-Control": "no-store" } });
  }
  return new Response(body, {
    headers: {
      ...headers,
      "Content-Type": isList ? "application/json" : "image/jpeg",
      // A re-edited photo gets a new address, so a photo's address never changes its contents.
      "Cache-Control": isList ? "public, max-age=60" : "public, max-age=31536000, immutable",
      ...(!isList && { "Cloudflare-CDN-Cache-Control": "public, max-age=86400" }),
    },
  });
}
