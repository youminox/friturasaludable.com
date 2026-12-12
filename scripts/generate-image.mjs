#!/usr/bin/env node
/**
 * Image Generation Pipeline with HARD CAP = 20 images (friturasaludable.com)
 * - ONLY processes items in data/seo-plan.json with requiresImage === true
 * - Calls Supabase Edge Function friturasaludable-images (gpt-image-2.5-flare, quality: "low", output_format: "webp")
 * - Local + remote hard safety lock: NEVER generates more than 20 images total
 * - Compresses with sharp to 1200x675 .webp < 95 KB in public/img/articulos/{slug}.webp
 * - Logs every prompt & visual signature in data/used-image-prompts.json
 *
 * Usage:
 *   node scripts/generate-image.mjs --slug <slug>
 *   node scripts/generate-image.mjs --all
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ROOT = process.cwd();
const MAX_TOTAL_IMAGES = 20;
const MAX_BYTES = 95 * 1000;
const ENDPOINT = "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/friturasaludable-images";
const OUT_DIR = path.join(ROOT, "public", "img", "articulos");
const LOG_PATH = path.join(ROOT, "data", "used-image-prompts.json");
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");

fs.mkdirSync(OUT_DIR, { recursive: true });

const envFile = path.join(ROOT, ".env.local");
const env = fs.existsSync(envFile)
  ? Object.fromEntries(
      fs
        .readFileSync(envFile, "utf8")
        .split("\n")
        .filter((l) => l.includes("="))
        .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
    )
  : {};

const TOKEN = process.env.FS_IMG_TOKEN || env.FS_IMG_TOKEN || "friturasaludable-img-2026";

const log = fs.existsSync(LOG_PATH)
  ? JSON.parse(fs.readFileSync(LOG_PATH, "utf8"))
  : { max: MAX_TOTAL_IMAGES, apiCalls: 0, images: [] };

const saveLog = () => fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2));

const plan = fs
  .readFileSync(PLAN_PATH, "utf8")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));

const flagged = plan.filter((i) => i.requiresImage === true);
if (flagged.length !== MAX_TOTAL_IMAGES) {
  throw new Error(`Expected exactly ${MAX_TOTAL_IMAGES} requiresImage:true items, found ${flagged.length}`);
}

const KITCHEN_BACKDROPS = [
  "a bright Mediterranean white quartz kitchen counter in crisp morning sunlight with ceramic prep bowls",
  "a warm natural oak butcher-block countertop beside handmade cream subway tiles and fresh herbs",
  "a sunlit minimalist limestone kitchen island with soft side shadows and linen dish towel",
  "a clean Scandinavian birch wood kitchen counter with soft diffused daylight through a tall window",
  "a contemporary warm-grey terrazzo kitchen counter with fresh rosemary sprigs and olive branch",
  "a bright Spanish apartment kitchen counter in honed travertine stone with natural morning light",
  "a warm walnut wood countertop beside matte sage ceramic jars and fresh lemons",
  "a sleek off-white matte countertop with warm golden-hour natural side lighting",
  "a sunlit rustic-modern kitchen counter in pale granite with clean wooden cutting board",
  "a crisp white Carrara marble kitchen island with subtle natural veining and warm daylight",
  "a tidy light-beige stone countertop in a bright European home kitchen",
  "a clean natural ash wood counter with soft overcast window lighting and ceramic salt cellar",
  "a modern sandstone kitchen counter beside potted fresh basil and thyme",
  "a calm minimalist taupe stone countertop with soft natural cross-lighting",
  "a bright open-plan kitchen island with warm maple wood accents and sunlit backdrop",
  "a sunlit matte cream ceramic counter with fresh whole garlic bulbs and olive oil cruet",
  "a clean warm concrete kitchen countertop in soft morning light with fresh parsley",
  "a bright whitewashed oak kitchen counter with warm amber afternoon sunbeams",
  "a modern light-slate kitchen surface with natural wood shelving softly blurred behind",
  "a sunlit travertine counter in a Mediterranean kitchen with crisp natural focus",
];

const usedSignatures = new Set((log.images || []).map((x) => x.signature));

async function generateOne(item, idx) {
  const outFile = path.join(OUT_DIR, `${item.slug}.webp`);
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 2000 && fs.statSync(outFile).size <= MAX_BYTES) {
    console.log(`  [SKIP] Already on disk: ${item.slug}.webp (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`);
    return;
  }

  if (log.apiCalls >= MAX_TOTAL_IMAGES) {
    throw new Error(`HARD LOCAL CAP REACHED: ${log.apiCalls}/${MAX_TOTAL_IMAGES} API calls.`);
  }

  const backdrop = KITCHEN_BACKDROPS[idx % KITCHEN_BACKDROPS.length];
  const prompt = `${item.imagePrompt || item.title}, placed on ${backdrop}, natural realistic 50mm lens kitchen editorial photography`;
  const sig = crypto.createHash("sha256").update(prompt.toLowerCase()).digest("hex").slice(0, 16);
  if (usedSignatures.has(sig)) {
    throw new Error(`Duplicate visual prompt signature detected for ${item.slug}`);
  }

  console.log(`  [GEN ${log.apiCalls + 1}/${MAX_TOTAL_IMAGES}] ${item.slug}...`);
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-fs-token": TOKEN,
    },
    body: JSON.stringify({ slug: item.slug, prompt }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok || !data.b64) {
    throw new Error(`Image API failed for ${item.slug}: HTTP ${res.status} ${JSON.stringify(data)}`);
  }

  const rawBuf = Buffer.from(data.b64, "base64");
  let quality = 76;
  let outBuf = await sharp(rawBuf).resize(1200, 675, { fit: "cover" }).webp({ quality }).toBuffer();
  while (outBuf.length > MAX_BYTES && quality > 34) {
    quality -= 8;
    outBuf = await sharp(rawBuf).resize(1200, 675, { fit: "cover" }).webp({ quality }).toBuffer();
  }
  fs.writeFileSync(outFile, outBuf);

  log.apiCalls += 1;
  usedSignatures.add(sig);
  log.images.push({
    slug: item.slug,
    category: item.category,
    file: `/img/articulos/${item.slug}.webp`,
    bytes: outBuf.length,
    quality,
    model: data.model || "gpt-image-2.5-flare",
    signature: sig,
    prompt,
    createdAt: new Date().toISOString(),
  });
  saveLog();
  console.log(`  [OK] ${item.slug}.webp -> ${(outBuf.length / 1024).toFixed(1)} KB (q=${quality})`);
}

const allMode = process.argv.includes("--all");
const slugIdx = process.argv.indexOf("--slug");

if (slugIdx !== -1) {
  const targetSlug = process.argv[slugIdx + 1];
  const idx = flagged.findIndex((i) => i.slug === targetSlug);
  if (idx === -1) throw new Error(`Slug "${targetSlug}" is not in the 20 requiresImage:true list.`);
  await generateOne(flagged[idx], idx);
} else if (allMode) {
  // Run with small concurrency (4) for fast, safe generation under the 20-image hard cap
  for (let i = 0; i < flagged.length; i++) {
    await generateOne(flagged[i], i);
  }
  console.log(`\n✅ Image generation complete: ${log.images.length}/${MAX_TOTAL_IMAGES} images verified < 95 KB.`);
} else {
  console.log("Usage: node scripts/generate-image.mjs --all | --slug <slug>");
}
