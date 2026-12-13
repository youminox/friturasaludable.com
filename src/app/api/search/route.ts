import { NextResponse, type NextRequest } from "next/server";
import { getCategories, getPublishedArticles } from "@/lib/content";

const SYNONYM_GROUPS: string[][] = [
  ["papas", "patatas", "papa", "patata"],
  ["camarones", "langostinos", "gambas", "camaron"],
  ["empanizados", "apanados", "rebozados", "empanado", "apanado"],
  ["boniato", "camote", "batata"],
  ["air fryer", "freidora de aire", "airfryer"],
  ["sin teflon", "sin pfas", "sin pfoa", "sin ptfe", "cristal", "acero inoxidable"],
  ["doble cesta", "dual zone", "dos cestas"],
];

function norm(str: string): string {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function expandTerms(queryNorm: string): string[] {
  const baseTerms = queryNorm.split(" ").filter((w) => w.length >= 2);
  const expanded = new Set<string>(baseTerms);
  for (const group of SYNONYM_GROUPS) {
    if (group.some((alias) => queryNorm.includes(alias))) {
      for (const alias of group) {
        for (const token of alias.split(" ")) {
          if (token.length >= 2) expanded.add(token);
        }
      }
    }
  }
  return Array.from(expanded);
}

const FEATURED_PATHS = [
  "/freidoras-de-aire/freidoras-de-aire-cristal-sin-teflon/",
  "/hornos-y-doble-cesta/freidoras-de-aire-doble-cesta-dual-zone/",
  "/comparativas/cosori-vs-ninja-freidora-de-aire/",
  "/accesorios/pulverizadores-aceite-vidrio-freidora-de-aire/",
  "/recetas/receta-de-malanga-frita-usando-freidora-de-aire/",
  "/recetas/receta-de-camarones-empanizados-usando-freidora-de-aire/",
  "/recetas/receta-de-gyozas-japonesas-usando-freidora-de-aire/",
  "/limpieza-y-mantenimiento/cesta-freidora-se-esta-pelando-es-peligroso/",
];

export async function GET(request: NextRequest) {
  const qRaw = request.nextUrl.searchParams.get("q") || "";
  const qNorm = norm(qRaw);

  // Strictly server-only published articles — NEVER leaks unpublished future vault items
  const published = getPublishedArticles();
  const catMap = new Map(getCategories().map((c) => [c.slug, c.shortName || c.name]));

  const formatItem = (a: (typeof published)[number]) => ({
    path: a.path,
    title: a.title,
    categoryName: catMap.get(a.category) || a.category,
    type: a.type,
    readingMinutes: a.readingMinutes,
    excerpt: a.excerpt,
  });

  if (!qNorm) {
    const featured = FEATURED_PATHS.map((p) => published.find((a) => a.path === p)).filter(
      (x): x is (typeof published)[number] => Boolean(x)
    );
    const items = featured.length >= 6 ? featured.slice(0, 8) : published.slice(0, 8);
    return NextResponse.json(
      { totalActive: published.length, results: items.map(formatItem) },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  }

  const terms = expandTerms(qNorm);
  const scored: { item: (typeof published)[number]; score: number }[] = [];

  for (const a of published) {
    const tNorm = norm(a.title);
    const kNorm = norm(a.primaryKeyword);
    const sNorm = norm(a.slug.replace(/-/g, " "));
    const eNorm = norm(a.excerpt);

    let score = 0;
    if (tNorm.includes(qNorm)) score += 25;
    if (kNorm.includes(qNorm)) score += 18;
    if (sNorm.includes(qNorm)) score += 12;

    for (const term of terms) {
      if (tNorm.includes(term)) score += 10;
      else if (kNorm.includes(term)) score += 8;
      else if (sNorm.includes(term)) score += 5;
      else if (eNorm.includes(term)) score += 3;
    }

    if (score > 0) {
      if (a.type === "transactional") score += 1;
      scored.push({ item: a, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return NextResponse.json(
    {
      totalActive: published.length,
      results: scored.slice(0, 12).map((x) => formatItem(x.item)),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
