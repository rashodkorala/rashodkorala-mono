import { z } from "zod";

const API = "https://lr.adobe.io";
const MAX_ATTEMPTS = 3;
const MAX_RETRY_WAIT_SECONDS = 10;

/** Long edge, in pixels, of the finished JPEGs the sync stores. */
export const RENDITION_SIZES = [640, 1280, 2048] as const;
export type RenditionSize = (typeof RENDITION_SIZES)[number];

export class LightroomError extends Error {
  readonly status: number;

  constructor(status: number, path: string) {
    super(
      status === 403
        ? `Adobe refused ${path} (403). The credential may not be entitled, or your account is not one of its beta users.`
        : `Lightroom answered ${status} for ${path}`,
    );
    this.name = "LightroomError";
    this.status = status;
  }
}

const page = <T extends z.ZodType>(resource: T) =>
  z.object({
    base: z.string().optional(),
    resources: z.array(resource),
    links: z.object({ next: z.object({ href: z.string() }).optional() }).optional(),
  });

const albumResource = z.object({
  id: z.string(),
  subtype: z.string().optional(),
  payload: z.object({ name: z.string().optional() }).optional(),
});

const albumAsset = z.object({
  asset: z.object({
    id: z.string(),
    updated: z.string(),
    payload: z.record(z.string(), z.unknown()),
  }),
});

export type LightroomAsset = z.infer<typeof albumAsset>["asset"];

export interface LightroomClient {
  getCatalogId(): Promise<string>;
  /** Throws unless exactly one album has this name. */
  findAlbumId(catalogId: string, name: string): Promise<string>;
  listAlbumPhotos(catalogId: string, albumId: string): Promise<LightroomAsset[]>;
  getRendition(catalogId: string, assetId: string, size: RenditionSize): Promise<Response>;
}

export function createLightroomClient(
  clientId: string,
  accessToken: string,
  fetcher: typeof fetch = fetch,
): LightroomClient {
  async function get(path: string): Promise<Response> {
    const url = new URL(path, API);
    // Paging links come from the response; the token must never follow one to another host.
    if (url.origin !== API) throw new Error(`Lightroom linked to another host: ${url.origin}`);
    for (let attempt = 1; ; attempt++) {
      const response = await fetcher(url, {
        headers: { "X-API-Key": clientId, Authorization: `Bearer ${accessToken}` },
      });
      if (response.ok) return response;
      await response.body?.cancel();
      const isBusy = response.status === 429 || response.status === 503;
      if (!isBusy || attempt === MAX_ATTEMPTS) throw new LightroomError(response.status, url.pathname);
      const askedSeconds = Number(response.headers.get("Retry-After")) || attempt * 2;
      await new Promise((resolve) => setTimeout(resolve, Math.min(askedSeconds, MAX_RETRY_WAIT_SECONDS) * 1000));
    }
  }

  async function getJson<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    const text = await (await get(path)).text();
    // Adobe prefixes every JSON response with this so it cannot run as a script.
    return schema.parse(JSON.parse(text.replace(/^while\s*\(\s*1\s*\)\s*\{\s*\}\s*/, "")));
  }

  async function getAllPages<T extends z.ZodType>(firstPath: string, resource: T): Promise<z.infer<T>[]> {
    const all: z.infer<T>[] = [];
    const seen = new Set<string>();
    let path: string | undefined = firstPath;
    while (path) {
      if (seen.has(path)) throw new Error("Lightroom paging repeated itself");
      seen.add(path);
      const current: z.infer<ReturnType<typeof page<T>>> = await getJson(path, page(resource));
      all.push(...current.resources);
      const next: string | undefined = current.links?.next?.href;
      path = next && new URL(next, current.base ?? new URL(path, API)).href;
    }
    return all;
  }

  return {
    async getCatalogId() {
      return (await getJson("/v2/catalog", z.object({ id: z.string() }))).id;
    },

    async findAlbumId(catalogId, name) {
      const albums = await getAllPages(`/v2/catalogs/${catalogId}/albums?limit=500`, albumResource);
      const matches = albums.filter(
        (album) =>
          album.subtype !== "collection_set" && album.payload?.name?.trim().toLowerCase() === name.toLowerCase(),
      );
      const [match] = matches;
      if (!match) throw new Error(`No Lightroom album is named "${name}"`);
      if (matches.length > 1) throw new Error(`${matches.length} Lightroom albums are named "${name}", keep one`);
      return match.id;
    },

    async listAlbumPhotos(catalogId, albumId) {
      const entries = await getAllPages(
        `/v2/catalogs/${catalogId}/albums/${albumId}/assets?embed=asset&subtype=image&order_after=-&limit=500`,
        albumAsset,
      );
      return entries.map((entry) => entry.asset);
    },

    getRendition(catalogId, assetId, size) {
      return get(`/v2/catalogs/${catalogId}/assets/${assetId}/renditions/${size}`);
    },
  };
}
