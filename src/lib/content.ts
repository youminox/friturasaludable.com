import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PER_PAGE } from "@/lib/site";

export interface Category {
  slug: string;
  name: string;
  shortName: string;
  badge: string;
  description: string;
}

export interface ArticleImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ArticleIndexEntry {
  path: string;
  slug: string;
  urlCategory: string;
  category: string;
  source: "wp" | "new";
  type: "informational" | "transactional";
  seoStatus: "indexed" | "vault";
  releaseAt: string;
  requiresImage?: boolean;
  title: string;
  seoTitle: string;
  excerpt: string;
  image: ArticleImage | null;
  datePublished: string;
  dateModified: string;
  words: number;
  readingMinutes: number;
  primaryKeyword: string;
  file: string;
}

export interface ComparisonData {
  columns: string[];
  rows: string[][];
}

export interface ArticleProduct {
  name: string;
  badge?: string;
  queryES: string;
  queryUS: string;
  specs?: Record<string, string>;
  idealFor?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
}

export interface ArticleFaq {
  q: string;
  a: string;
}

export interface RecipeSchemaData {
  prepTime: string;
  cookTime: string;
  totalTime: string;
  recipeYield: string;
  recipeIngredient: string[];
  recipeInstructions: string[];
}

export interface ArticleDoc {
  source: "wp" | "new";
  type: "informational" | "transactional";
  seoStatus: "indexed" | "vault";
  releaseAt: string;
  requiresImage?: boolean;
  slug: string;
  urlCategory: string;
  category: string;
  path: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  datePublished: string;
  dateModified: string;
  readingMinutes: number;
  image: ArticleImage | null;
  quickAnswer: string;
  keyPoints?: string[];
  comparison?: ComparisonData;
  products?: ArticleProduct[];
  html: string;
  toc?: { id: string; text: string }[];
  faqs?: ArticleFaq[];
  recipe?: RecipeSchemaData;
}

const ROOT = process.cwd();

let catsCache: Category[] | null = null;
let indexCache: ArticleIndexEntry[] | null = null;
let byPathCache: Map<string, ArticleIndexEntry> | null = null;
let relatedCache: Record<string, string[]> | null = null;

function readJson<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function getCategories(): Category[] {
  if (!catsCache) {
    catsCache = readJson<Category[]>("data/categories.json", []);
  }
  return catsCache;
}

export function getCategory(slug: string): Category | undefined {
  return getCategories().find((c) => c.slug === slug);
}

export function getAllIndexEntries(): ArticleIndexEntry[] {
  if (!indexCache) {
    indexCache = readJson<ArticleIndexEntry[]>("data/articles-index.json", []);
    byPathCache = new Map(indexCache.map((a) => [a.path, a]));
  }
  return indexCache;
}

export function getIndexByPath(urlPath: string): ArticleIndexEntry | undefined {
  getAllIndexEntries();
  const normalized = urlPath.endsWith("/") ? urlPath : `${urlPath}/`;
  return byPathCache?.get(normalized);
}

/**
 * Core ISR Vault Gate (fuxion.site model — zero cron jobs, $0 cost on Vercel)
 * - All surviving WP articles (seoStatus: "indexed") and Wave-1 new articles are always published.
 * - Vault articles (seoStatus: "vault") unlock automatically on or after their individual releaseAt date.
 * - Supports optional VAULT_PAUSE_UNTIL (YYYY-MM-DD) or VAULT_DRIP_DISABLED=true emergency pause.
 */
export function isArticlePublished(
  article: Pick<ArticleIndexEntry, "seoStatus" | "releaseAt">,
  now: Date = new Date()
): boolean {
  if (article.seoStatus === "indexed") return true;
  if (process.env.VAULT_DRIP_DISABLED === "true") return false;
  const todayIso = now.toISOString().slice(0, 10);
  const pauseUntil = (process.env.VAULT_PAUSE_UNTIL || "").trim();
  if (pauseUntil && todayIso < pauseUntil) {
    return false;
  }
  return article.releaseAt <= todayIso;
}

export function getPublishedArticles(now: Date = new Date()): ArticleIndexEntry[] {
  return getAllIndexEntries().filter((a) => isArticlePublished(a, now));
}

export function getPublishedByCategory(catSlug: string, now: Date = new Date()): ArticleIndexEntry[] {
  return getPublishedArticles(now).filter((a) => a.category === catSlug);
}

export function getCategoryPageCount(catSlug: string, now: Date = new Date()): number {
  const count = getPublishedByCategory(catSlug, now).length;
  return Math.max(1, Math.ceil(count / PER_PAGE));
}

export function getFeaturedImageArticles(limit = 20, now: Date = new Date()): ArticleIndexEntry[] {
  const pub = getPublishedArticles(now);
  const aiFeatured = pub.filter((a) => a.requiresImage === true && a.image?.src);
  if (aiFeatured.length >= limit) return aiFeatured.slice(0, limit);
  const wpWithImg = pub.filter((a) => !a.requiresImage && a.image?.src);
  return [...aiFeatured, ...wpWithImg].slice(0, limit);
}

export function loadArticleDoc(urlCategory: string, slug: string): ArticleDoc | null {
  const targetPath = `/${urlCategory}/${slug}/`;
  const entry = getIndexByPath(targetPath);
  if (!entry) return null;
  try {
    const raw = fs.readFileSync(path.join(ROOT, entry.file), "utf8");
    return JSON.parse(raw) as ArticleDoc;
  } catch {
    return null;
  }
}

export function getRelatedArticles(articlePath: string, limit = 6, now: Date = new Date()): ArticleIndexEntry[] {
  if (!relatedCache) {
    relatedCache = readJson<Record<string, string[]>>("data/related.json", {});
  }
  const current = getIndexByPath(articlePath);
  const paths = relatedCache[articlePath] || [];
  const resolved: ArticleIndexEntry[] = [];
  for (const p of paths) {
    const e = getIndexByPath(p);
    if (!e || e.path === articlePath) continue;
    // Strict vault synchronization: never link to unpublished future vault articles
    if (!isArticlePublished(e, now)) continue;
    if (current && e.releaseAt > current.releaseAt) continue;
    resolved.push(e);
    if (resolved.length >= limit) break;
  }
  if (resolved.length < limit && current) {
    const fallback = getPublishedByCategory(current.category, now).filter(
      (a) => a.path !== articlePath && a.releaseAt <= current.releaseAt && !resolved.some((r) => r.path === a.path)
    );
    resolved.push(...fallback.slice(0, limit - resolved.length));
  }
  return resolved;
}
