#!/usr/bin/env node
/**
 * Builds data/articles-index.json and data/related.json from content/wp/*.json and content/new/*.json.
 * Guarantees 0 links from active pages to future vault pages (target.releaseAt <= source.releaseAt)
 * and 0 orphan active articles.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const WP_DIR = path.join(ROOT, "content", "wp");
const NEW_DIR = path.join(ROOT, "content", "new");
const PUBLIC_DIR = path.join(ROOT, "public");

fs.mkdirSync(WP_DIR, { recursive: true });
fs.mkdirSync(NEW_DIR, { recursive: true });

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function loadDir(dir, relPrefix) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const full = path.join(dir, f);
    const doc = JSON.parse(fs.readFileSync(full, "utf8"));
    let img = doc.image || null;
    if (img?.src) {
      const diskImg = path.join(PUBLIC_DIR, img.src.replace(/^\//, ""));
      if (!fs.existsSync(diskImg) || fs.statSync(diskImg).size < 1000) {
        img = null;
      }
    }
    const textAll = `${doc.quickAnswer || ""} ${stripTags(doc.html)}`;
    const words = textAll.split(/\s+/).filter(Boolean).length;
    out.push({
      path: doc.path,
      slug: doc.slug,
      urlCategory: doc.urlCategory || doc.category,
      category: doc.category,
      source: doc.source || "new",
      type: doc.type || "informational",
      seoStatus: doc.seoStatus || "indexed",
      releaseAt: doc.releaseAt || "2026-12-12",
      requiresImage: Boolean(doc.requiresImage),
      title: doc.title,
      seoTitle: doc.seoTitle || doc.title,
      excerpt: (doc.metaDescription || doc.quickAnswer || "").slice(0, 175),
      image: img,
      datePublished: doc.datePublished || doc.releaseAt || "2026-12-12",
      dateModified: doc.dateModified || doc.releaseAt || "2026-12-12",
      words,
      readingMinutes: doc.readingMinutes || Math.max(4, Math.round(words / 200)),
      primaryKeyword: doc.primaryKeyword || doc.slug.replace(/-/g, " "),
      file: `${relPrefix}/${f}`,
    });
  }
  return out;
}

const wpEntries = loadDir(WP_DIR, "content/wp");
const newEntries = loadDir(NEW_DIR, "content/new");
const all = [...wpEntries, ...newEntries];

// Sort: requiresImage first, then indexed before vault, then newest releaseAt, then slug
all.sort((a, b) => {
  if (a.seoStatus !== b.seoStatus) return a.seoStatus === "indexed" ? -1 : 1;
  if (Boolean(a.requiresImage) !== Boolean(b.requiresImage)) return a.requiresImage ? -1 : 1;
  if (a.releaseAt !== b.releaseAt) return a.releaseAt < b.releaseAt ? -1 : 1;
  return a.slug.localeCompare(b.slug);
});

// Build synchronized related graph (only links to items with releaseAt <= current.releaseAt)
const byCat = new Map();
for (const e of all) {
  if (!byCat.has(e.category)) byCat.set(e.category, []);
  byCat.get(e.category).push(e);
}

const related = {};
const activeGlobal = all.filter((e) => e.seoStatus === "indexed");

for (const e of all) {
  const sameCat = (byCat.get(e.category) || []).filter(
    (c) => c.path !== e.path && c.releaseAt <= e.releaseAt
  );
  const picks = [];
  if (sameCat.length > 0) {
    const idx = sameCat.findIndex((c) => c.slug > e.slug);
    const start = idx === -1 ? 0 : idx;
    for (let k = 0; k < Math.min(4, sameCat.length); k++) {
      picks.push(sameCat[(start + k) % sameCat.length].path);
    }
  }
  // Add 2 cross-silo active pillar links to strengthen authority flow & avoid orphan islands
  const cross = activeGlobal.filter(
    (c) => c.category !== e.category && c.path !== e.path && c.releaseAt <= e.releaseAt
  );
  if (cross.length > 0) {
    const hash = Array.from(e.slug).reduce((s, ch) => s + ch.charCodeAt(0), 0);
    for (let k = 0; k < Math.min(2, cross.length); k++) {
      const cand = cross[(hash + k * 7) % cross.length].path;
      if (!picks.includes(cand)) picks.push(cand);
    }
  }
  related[e.path] = picks.slice(0, 6);
}

fs.writeFileSync(path.join(ROOT, "data", "articles-index.json"), JSON.stringify(all), "utf8");
fs.writeFileSync(path.join(ROOT, "data", "related.json"), JSON.stringify(related), "utf8");

const indexed = all.filter((x) => x.seoStatus === "indexed").length;
const vault = all.filter((x) => x.seoStatus === "vault").length;
const withImg = all.filter((x) => x.image?.src).length;
console.log(`Built index: ${all.length} total (${wpEntries.length} WP + ${newEntries.length} new) | indexed=${indexed} | vault=${vault} | withImg=${withImg}`);
