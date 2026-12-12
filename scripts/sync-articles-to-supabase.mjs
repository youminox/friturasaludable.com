#!/usr/bin/env node
/**
 * Syncs currently published (active) articles from data/articles-index.json into
 * Supabase table public.friturasaludable_articles via the friturasaludable-chat Edge Function.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ENDPOINT = "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/friturasaludable-chat";
const SYNC_KEY = "friturasaludable-sync-2026";

const categories = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "categories.json"), "utf8"));
const catMap = new Map(categories.map((c) => [c.slug, c.name]));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "articles-index.json"), "utf8"));
const today = new Date().toISOString().slice(0, 10);

const active = index.filter((a) => a.seoStatus === "indexed" || (a.seoStatus === "vault" && a.releaseAt <= today));

const rows = active.map((a) => ({
  slug: a.slug,
  title: a.title,
  category: a.category,
  category_name: catMap.get(a.category) || a.category,
  url_path: a.path,
  excerpt: a.excerpt || "",
  featured_image: a.image?.src || null,
  read_time: `${a.readingMinutes || 6} min`,
  search_text: `${a.title} ${a.primaryKeyword || ""} ${a.category} ${a.excerpt || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""),
  active: true,
}));

const CHUNK = 100;
for (let i = 0; i < rows.length; i += CHUNK) {
  const chunk = rows.slice(i, i + CHUNK);
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-sync-key": SYNC_KEY },
    body: JSON.stringify({ mode: "sync_articles", articles: chunk }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(`Sync failed at offset ${i}: ${res.status} ${JSON.stringify(data)}`);
  }
  console.log(`Synced ${Math.min(i + CHUNK, rows.length)}/${rows.length} active articles to Supabase`);
}
