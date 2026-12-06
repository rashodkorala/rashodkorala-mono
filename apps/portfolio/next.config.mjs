/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@rashodkorala/posthog-next", "@rashodkorala/brand"],
  async redirects() {
    return [
      // "Work" became Projects (+ Digest for case studies). /work/{slug} is resolved in
      // app/work/[slug] because a slug there can be either a project or a case study.
      { source: "/work", destination: "/projects", permanent: true },
      { source: "/work/projects", destination: "/projects", permanent: true },
      { source: "/work/projects/:slug", destination: "/projects/:slug", permanent: true },
      // Renamed slugs (old links keep working).
      { source: "/work/atlier", destination: "/projects/atelier", permanent: true },
      { source: "/projects/atlier", destination: "/projects/atelier", permanent: true },
    ];
  },
  async rewrites() {
    // The dither tool is its own deployment (separate repo, built with base path
    // /dithertool); proxy it so it lives at rashodkorala.com/dithertool.
    const dithertool = process.env.DITHERTOOL_URL?.trim().replace(/\/+$/, "");
    if (!dithertool) return [];
    return [
      // The app's index lives at /dithertool/ upstream; don't rely on the host
      // resolving the slashless path.
      { source: "/dithertool", destination: `${dithertool}/dithertool/` },
      { source: "/dithertool/:path*", destination: `${dithertool}/dithertool/:path*` },
    ];
  },
};

export default nextConfig;
