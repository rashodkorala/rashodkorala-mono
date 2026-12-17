import { IMAGE_ROUTE, MEDIA_WIDTHS, SUPABASE_MEDIA_PATH, isResizable, type MediaWidth } from "./shared";

/** The slice of the Cloudflare Images binding this route uses. */
export interface ImagesBinding {
  input(stream: ReadableStream<Uint8Array>): {
    transform(options: { width: number; fit: "scale-down" }): {
      output(options: { format: OutputFormat; quality: number }): Promise<{ response(): Response }>;
    };
  };
}

/** The slice of the static assets binding this route uses. */
export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

type OutputFormat = "image/avif" | "image/webp" | "image/jpeg";

export interface ImageRouteOptions {
  images: ImagesBinding | undefined;
  assets: AssetsBinding | undefined;
  /** The project URL, e.g. https://xyz.supabase.co. Only its media bucket is accepted; without it, only local files are. */
  supabaseUrl?: string;
}

const QUALITY = 80;
const ONE_YEAR = "public, max-age=31536000, immutable";

function negotiateFormat(accept: string | null): OutputFormat {
  if (accept?.includes("image/avif")) return "image/avif";
  if (accept?.includes("image/webp")) return "image/webp";
  return "image/jpeg";
}

function parseWidth(value: string | null): MediaWidth | null {
  const width = Number(value);
  return (MEDIA_WIDTHS as readonly number[]).includes(width) ? (width as MediaWidth) : null;
}

/**
 * GET /img?src=<supabase media URL or /public path>&w=<ladder width>.
 * Resizes with Cloudflare Images and caches per format. When resizing fails
 * (no binding, quota exceeded, unsupported file) it redirects to the original,
 * so an image is never broken by the optimizer.
 */
export async function handleImageRequest(request: Request, options: ImageRouteOptions): Promise<Response> {
  const url = new URL(request.url);
  const src = url.searchParams.get("src") ?? "";
  const width = parseWidth(url.searchParams.get("w"));
  const isRemote =
    options.supabaseUrl !== undefined &&
    src.startsWith(options.supabaseUrl.replace(/\/+$/, "") + SUPABASE_MEDIA_PATH);
  if (!width || !isResizable(src) || (src.startsWith("https://") && !isRemote)) {
    return new Response("Invalid image request", { status: 400 });
  }
  const original = new URL(src, url.origin);
  // A failed resize redirects to the original, so it must never point at another site.
  if (!isRemote && original.origin !== url.origin) {
    return new Response("Invalid image request", { status: 400 });
  }

  const format = negotiateFormat(request.headers.get("Accept"));
  // The Cache API ignores Vary, so the format is part of the key.
  const cacheKey = new Request(`${url.origin}${IMAGE_ROUTE}?src=${encodeURIComponent(src)}&w=${width}&f=${format}`);
  const cache = typeof caches === "undefined" ? undefined : (caches as unknown as { default: Cache }).default;
  const cached = await cache?.match(cacheKey);
  if (cached) return cached;

  try {
    if (!options.images) throw new Error("No IMAGES binding");
    const source = isRemote
      ? await fetch(original)
      : await (options.assets ?? { fetch }).fetch(new Request(original));
    if (!source.ok || !source.body) throw new Error(`Source responded ${source.status}`);

    const transformed = (
      await options.images.input(source.body).transform({ width, fit: "scale-down" }).output({ format, quality: QUALITY })
    ).response();
    const response = new Response(transformed.body, {
      headers: { "Content-Type": format, "Cache-Control": ONE_YEAR, Vary: "Accept" },
    });
    await cache?.put(cacheKey, response.clone());
    return response;
  } catch (error) {
    console.error(`[img] serving original for ${src}:`, error);
    return new Response(null, {
      status: 302,
      headers: { Location: original.href, "Cache-Control": "public, max-age=300" },
    });
  }
}
