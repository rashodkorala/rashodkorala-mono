/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Crawlers that get page metadata in <head> instead of streamed into <body>. This is
  // Next's default list plus Googlebot (it runs JavaScript, but can ignore a canonical in
  // <body>) and the AI search crawlers, which read the HTML as sent.
  htmlLimitedBots:
    /Googlebot|(?:^|[^\w-])[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|meta-externalagent|meta-externalfetcher|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User/i,
  transpilePackages: ["@rashodkorala/posthog-next", "@rashodkorala/brand", "@rashodkorala/site-content"],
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
