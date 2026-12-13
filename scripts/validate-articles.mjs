#!/usr/bin/env node
/**
 * Strict Quality, SEO, Word-Count, Image-Cap & Vault-Sync Validator for friturasaludable.com
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const WP_DIR = path.join(ROOT, "content", "wp");
const NEW_DIR = path.join(ROOT, "content", "new");
const PUBLIC_DIR = path.join(ROOT, "public");
const IMG_LOG = path.join(ROOT, "data", "used-image-prompts.json");

const BANNED_PHRASES = [
  "en el mundo actual",
  "introducción a la cocción saludable",
  "nos embarcamos en un viaje",
  "sumérgete en",
  "en conclusión",
  "es crucial destacar",
  "título seo sugerido",
  "título seo:",
  "claro, aquí tienes",
  "play on youtube",
  "por supuesto, aquí tienes",
  "bienvenidos a un viaje",
];

const DANGLING_STOPWORDS = new Set([
  "de", "la", "el", "que", "en", "y", "a", "o", "u", "e", "con", "sin", "para", "por",
  "del", "al", "las", "los", "un", "una", "unos", "unas", "tu", "tus", "su", "sus",
  "mi", "mis", "se", "ni", "como", "cómo", "mas", "más", "sobre", "entre", "hacia",
  "hasta", "desde", "segun", "según", "ante", "bajo", "contra",
]);

function hasDanglingSeoTitle(st) {
  const s = String(st || "").trim();
  if (!s) return true;
  if (/[:|,\-–—¡¿(]$/.test(s)) return true;
  const opens = (s.match(/\(/g) || []).length;
  const closes = (s.match(/\)/g) || []).length;
  if (opens !== closes) return true;
  const words = s.split(/\s+/).filter(Boolean);
  const last = (words[words.length - 1] || "")
    .replace(/^[^\wáéíóúñÁÉÍÓÚÑ]+|[^\wáéíóúñÁÉÍÓÚÑ]+$/g, "")
    .toLowerCase();
  return DANGLING_STOPWORDS.has(last);
}

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const errors = [];
const seenPaths = new Set();
const seenTitles = new Set();
const seenSeoTitles = new Set();
const seenDescs = new Set();
const pathToRelease = new Map();

const allDocs = [];
for (const [dir, src] of [
  [WP_DIR, "wp"],
  [NEW_DIR, "new"],
]) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const full = path.join(dir, f);
    const raw = fs.readFileSync(full, "utf8");
    const bytes = Buffer.byteLength(raw, "utf8");
    const doc = JSON.parse(raw);
    allDocs.push({ doc, src, file: f, bytes });
    pathToRelease.set(doc.path, doc.releaseAt || "2026-12-12");
  }
}

let wpCount = 0;
let newT = 0;
let newI = 0;
let newWithImg = 0;
let minTWords = Infinity;
let maxTWords = 0;
let minIWords = Infinity;
let maxIWords = 0;

for (const { doc, src, file, bytes } of allDocs) {
  const tag = `${src}/${file}`;
  if (seenPaths.has(doc.path)) errors.push(`${tag}: duplicate path ${doc.path}`);
  seenPaths.add(doc.path);

  if (seenSeoTitles.has((doc.seoTitle || "").toLowerCase())) {
    errors.push(`${tag}: duplicate seoTitle "${doc.seoTitle}"`);
  }
  seenSeoTitles.add((doc.seoTitle || "").toLowerCase());
  if (hasDanglingSeoTitle(doc.seoTitle)) {
    errors.push(`${tag}: dangling or malformed seoTitle "${doc.seoTitle}"`);
  }
  if (seenDescs.has((doc.metaDescription || "").toLowerCase())) {
    errors.push(`${tag}: duplicate metaDescription`);
  }
  seenDescs.add((doc.metaDescription || "").toLowerCase());

  // Check banned phrases & vault-safe internal links across BOTH wp and new
  const rawCheckText = `${doc.title || ""} ${doc.seoTitle || ""} ${doc.metaDescription || ""} ${doc.quickAnswer || ""} ${stripTags(doc.html)}`.toLowerCase();
  for (const bp of BANNED_PHRASES) {
    if (rawCheckText.includes(bp)) errors.push(`${tag}: contains banned phrase "${bp}"`);
  }
  const allHrefs = Array.from(String(doc.html || "").matchAll(/href=["'](\/[^"']+)["']/g)).map((m) => m[1]);
  for (const h of allHrefs) {
    const tgtRel = pathToRelease.get(h);
    if (tgtRel && tgtRel > (doc.releaseAt || "2026-12-12")) {
      errors.push(`${tag}: links to future vault URL ${h} (${tgtRel} > ${doc.releaseAt})`);
    }
  }

  if (src === "wp") {
    wpCount++;
  } else {
    if (doc.type === "transactional") newT++;
    else newI++;

    if (seenTitles.has(doc.title)) errors.push(`${tag}: duplicate title`);
    seenTitles.add(doc.title);

    // Total rendered word count (quickAnswer + keyPoints + comparison + products + html + faqs)
    const kpText = (doc.keyPoints || []).join(" ");
    const compText = doc.comparison
      ? `${doc.comparison.columns.join(" ")} ${doc.comparison.rows.flat().join(" ")}`
      : "";
    const prodText = (doc.products || [])
      .map((p) => `${p.name} ${p.idealFor || ""} ${p.summary || ""} ${(p.pros || []).join(" ")} ${(p.cons || []).join(" ")}`)
      .join(" ");
    const faqText = (doc.faqs || []).map((f) => `${f.q} ${f.a}`).join(" ");
    const fullPlain = `${doc.title} ${doc.quickAnswer || ""} ${kpText} ${compText} ${prodText} ${stripTags(doc.html)} ${faqText}`;
    const words = fullPlain.split(/\s+/).filter(Boolean).length;

    if (doc.type === "transactional") {
      minTWords = Math.min(minTWords, words);
      maxTWords = Math.max(maxTWords, words);
      if (words < 1100) errors.push(`${tag}: transactional word count ${words} < 1100`);
    } else {
      minIWords = Math.min(minIWords, words);
      maxIWords = Math.max(maxIWords, words);
      if (words < 850) errors.push(`${tag}: informational word count ${words} < 850`);
      if (doc.image) errors.push(`${tag}: informational article must NOT have generated image`);
    }

    if (doc.image?.src) {
      newWithImg++;
      if (!doc.requiresImage) errors.push(`${tag}: image set on non-requiresImage item`);
      const imgFile = path.join(PUBLIC_DIR, doc.image.src.replace(/^\//, ""));
      if (!fs.existsSync(imgFile)) {
        errors.push(`${tag}: missing image file ${doc.image.src}`);
      } else {
        const imgBytes = fs.statSync(imgFile).size;
        if (imgBytes >= 100 * 1000) errors.push(`${tag}: image ${imgBytes} bytes >= 100 KB`);
        if (bytes + imgBytes >= 250 * 1000) errors.push(`${tag}: total payload >= 250 KB`);
      }
    } else {
      if (doc.requiresImage) errors.push(`${tag}: requiresImage=true but image is null`);
      if (bytes >= 150 * 1000) errors.push(`${tag}: JSON payload >= 150 KB`);
    }
  }
}

// Validate image log hard cap
let apiCalls = 0;
if (fs.existsSync(IMG_LOG)) {
  const il = JSON.parse(fs.readFileSync(IMG_LOG, "utf8"));
  apiCalls = il.apiCalls || 0;
  if (apiCalls > 20) errors.push(`Image log apiCalls=${apiCalls} exceeds hard cap 20!`);
}

console.log("=== ARTICLE & SEO VALIDATION REPORT ===");
console.log(`WP surviving/consolidated articles: ${wpCount}`);
console.log(`New articles: ${newT + newI} (${newT} transactional, ${newI} informational)`);
if (newT > 0) console.log(`Transactional word count range: ${minTWords} – ${maxTWords} words (min required: 1100)`);
if (newI > 0) console.log(`Informational word count range: ${minIWords} – ${maxIWords} words (min required: 850)`);
console.log(`New articles with verified <100KB WebP image: ${newWithImg} (API calls logged: ${apiCalls}/20)`);

if (errors.length > 0) {
  console.error(`\n❌ VALIDATION FAILED (${errors.length} errors):`);
  for (const e of errors.slice(0, 30)) console.error("  -", e);
  process.exit(1);
}

console.log("✅ VALIDATION PASSED WITH 0 ERRORS!");
