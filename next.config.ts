import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

type RedirectItem = { source: string; destination: string; reason?: string };

const root = process.cwd();
const readJson = <T,>(rel: string, fallback: T): T => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")) as T;
  } catch {
    return fallback;
  }
};

const wpRedirects = readJson<RedirectItem[]>("data/redirects.json", []);

const nextConfig: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/*": ["./content/**/*", "./data/**/*"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [400, 640, 828, 1080, 1200],
    imageSizes: [96, 128, 256, 384],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "images-na.ssl-images-amazon.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/img/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  async redirects() {
    const esc = (s: string) => s.replace(/[():*+?!{}]/g, (c) => "\\" + c);
    const to301 = (r: RedirectItem) => ({
      source: esc(r.source),
      destination: r.destination,
      statusCode: 301,
    });

    return [
      // All 262 audited 1-hop 301s (change_url_301 + merge_301 + bare legacy archive roots)
      // IMPORTANT: NEVER wildcard /curiosidades/:slug*, /resenas/:slug*, or /problemas-y-soluciones/:slug*
      // because 16 keep_and_boost posts serve 200 OK at those exact historical paths.
      ...wpRedirects.map(to301),
      // Legacy sitemaps & AMP
      { source: "/wp-sitemap.xml", destination: "/sitemap-index.xml", statusCode: 301 },
      { source: "/wp-sitemap-:rest.xml", destination: "/sitemap-index.xml", statusCode: 301 },
      { source: "/sitemap.xml", destination: "/sitemap-index.xml", statusCode: 301 },
      { source: "/sitemap_index.xml", destination: "/sitemap-index.xml", statusCode: 301 },
      { source: "/:cat/:slug/amp/", destination: "/:cat/:slug/", statusCode: 301 },
      { source: "/:cat/:slug/attachment/:name/", destination: "/:cat/:slug/", statusCode: 301 },
    ];
  },
};

export default nextConfig;
