import { getCategories, getPublishedByCategory } from "@/lib/content";
import { LAUNCH_DATE, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export async function GET() {
  const nowIso = new Date().toISOString().slice(0, 10);
  const cats = getCategories();

  const entries: { loc: string; lastmod: string }[] = [
    { loc: `${SITE_URL}/sitemaps/pages.xml`, lastmod: nowIso },
  ];

  for (const c of cats) {
    const published = getPublishedByCategory(c.slug);
    if (published.length > 0) {
      const latest = published.reduce(
        (max, a) => {
          const d = a.seoStatus === "vault" ? a.releaseAt : a.dateModified;
          return d > max ? d : max;
        },
        LAUNCH_DATE
      );
      entries.push({ loc: `${SITE_URL}/sitemaps/${c.slug}.xml`, lastmod: latest });
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <sitemap>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
  </sitemap>`
  )
  .join("\n")}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
