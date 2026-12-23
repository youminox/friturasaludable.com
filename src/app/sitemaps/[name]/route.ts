import {
  getCategories,
  getCategory,
  getCategoryPageCount,
  getPublishedByCategory,
} from "@/lib/content";
import { LAUNCH_DATE, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const cleanName = name.replace(/\.xml$/i, "");

  let urls: { loc: string; lastmod: string; changefreq: string; priority: string }[] = [];

  if (cleanName === "pages") {
    const staticPages = [
      { path: "/", priority: "1.0", changefreq: "daily" },
      { path: "/calculadora-freidora-de-aire/", priority: "0.9", changefreq: "monthly" },
      { path: "/sobre-nosotros/", priority: "0.6", changefreq: "monthly" },
      { path: "/carlos-eden-lingan-borja/", priority: "0.7", changefreq: "monthly" },
      { path: "/hola-hablamos/", priority: "0.5", changefreq: "monthly" },
      { path: "/aviso-afiliados-amazon/", priority: "0.4", changefreq: "yearly" },
      { path: "/aviso-legal/", priority: "0.3", changefreq: "yearly" },
      { path: "/politica-privacidad/", priority: "0.3", changefreq: "yearly" },
      { path: "/politica-de-cookies/", priority: "0.3", changefreq: "yearly" },
      { path: "/terminos-y-condiciones/", priority: "0.3", changefreq: "yearly" },
    ];
    for (const p of staticPages) {
      urls.push({
        loc: `${SITE_URL}${p.path}`,
        lastmod: LAUNCH_DATE,
        changefreq: p.changefreq,
        priority: p.priority,
      });
    }
    for (const c of getCategories()) {
      urls.push({
        loc: `${SITE_URL}/${c.slug}/`,
        lastmod: LAUNCH_DATE,
        changefreq: "weekly",
        priority: "0.8",
      });
      const totalPages = getCategoryPageCount(c.slug);
      for (let p = 2; p <= totalPages; p++) {
        urls.push({
          loc: `${SITE_URL}/${c.slug}/pagina/${p}/`,
          lastmod: LAUNCH_DATE,
          changefreq: "weekly",
          priority: "0.6",
        });
      }
    }
  } else {
    const cat = getCategory(cleanName);
    if (!cat) {
      return new Response("Not Found", { status: 404 });
    }
    const published = getPublishedByCategory(cat.slug);
    urls = published.map((a) => ({
      loc: `${SITE_URL}${a.path}`,
      lastmod: a.seoStatus === "vault" ? a.releaseAt : a.dateModified,
      changefreq: "monthly",
      priority: a.type === "transactional" ? "0.8" : "0.7",
    }));
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
