import { env } from "cloudflare:workers";
import { handleImageRequest } from "@rashodkorala/image/route";

export function GET(request: Request) {
  return handleImageRequest(request, {
    images: env.IMAGES,
    assets: env.ASSETS,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
  });
}
