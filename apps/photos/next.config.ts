import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@rashodkorala/posthog-next", "@rashodkorala/brand"],
  images: {
    // Vercel's image optimization quota is spent (402s), so serve originals
    // until the move to Cloudflare Workers.
    unoptimized: true,
    domains: ['images.unsplash.com', 'supabase.co', 'okpdetusefuwkxiksksc.supabase.co'],
  },
};

export default nextConfig;
