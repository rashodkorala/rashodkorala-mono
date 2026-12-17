import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@rashodkorala/posthog-next", "@rashodkorala/brand", "@rashodkorala/site-content"],
};

export default nextConfig;
