import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@rashodkorala/posthog-next", "@rashodkorala/brand"],
  // The intro now plays over the home page.
  async redirects() {
    return [{ source: "/intro", destination: "/", permanent: true }];
  },
};

export default nextConfig;
