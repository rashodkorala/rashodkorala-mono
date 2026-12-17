/**
 * The only widths the image route produces. Five sizes x ~125 stored images stays
 * far under Cloudflare Images' 5,000 free unique transformations a month.
 */
export const MEDIA_WIDTHS = [384, 640, 1080, 1600, 2048] as const;

export type MediaWidth = (typeof MEDIA_WIDTHS)[number];

/** Path of the route each app mounts at app/img/route.ts. */
export const IMAGE_ROUTE = "/img";

/** Public objects in the Supabase `media` bucket, the only remote source the route accepts. */
export const SUPABASE_MEDIA_PATH = "/storage/v1/object/public/media/";

const SUPABASE_MEDIA_URL = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/[^?#]+$/;
// URLs treat a backslash as a slash and drop tabs and line breaks, so "/\example.com" would lead to another site.
const LOCAL_IMAGE = /^\/(?!\/)[^?#\\\t\r\n]+\.(?:jpe?g|png|webp|avif|gif)$/i;

/** Whether `src` can go through the image route: a Supabase media object or a raster file in /public. */
export function isResizable(src: string): boolean {
  return SUPABASE_MEDIA_URL.test(src) || LOCAL_IMAGE.test(src);
}

export function imageRouteUrl(src: string, width: MediaWidth): string {
  return `${IMAGE_ROUTE}?src=${encodeURIComponent(src)}&w=${width}`;
}
