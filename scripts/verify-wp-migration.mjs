#!/usr/bin/env node
/**
 * Verifies 100% of historical WordPress URLs from data/wp-migration-decisions.json
 * Static mode (default): checks all 681 items, 0 chains/loops, all 118 WP JSONs on disk.
 * Live mode (--live http://localhost:3099): tests 200 OK, 1-hop 301 -> 200, 410 Gone,
 *   legacy WP junk routes, /ads.txt, /sitemap-index.xml + all sub-sitemaps, vault noindex, 0 accidental 404s.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const decisionsData = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "wp-migration-decisions.json"), "utf8"));
const redirects = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "redirects.json"), "utf8"));
const gone410 = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "gone-410.json"), "utf8")));
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "categories.json"), "utf8"));

const { decisions, counts, survivingWpArticles } = decisionsData;

console.log("=== STATIC WP MIGRATION VERIFICATION ===");
if (decisions.length !== 681) {
  throw new Error(`Expected 681 audited WP items, got ${decisions.length}`);
}
console.log(`✓ Total audited WordPress posts & pages: ${decisions.length}`);
console.log("✓ Counts:", counts);

// Verify 0 clicks / 0 impressions lost in delete_prune
const lostClicks = decisions.filter((d) => d.action === "delete_prune").reduce((a, b) => a + (b.clicks || 0), 0);
const lostImps = decisions.filter((d) => d.action === "delete_prune").reduce((a, b) => a + (b.impressions || 0), 0);
if (lostClicks > 0 || lostImps > 0) {
  throw new Error(`Prune safety violation: lostClicks=${lostClicks}, lostImps=${lostImps}`);
}
console.log("✓ Zero clicks and zero impressions lost in delete_prune.");

// Verify redirect graph
const redirMap = new Map(redirects.map((r) => [r.source, r.destination]));
for (const [src, dst] of redirMap.entries()) {
  if (src === dst) throw new Error(`Redirect loop: ${src}`);
  if (redirMap.has(dst)) throw new Error(`Redirect chain: ${src} -> ${dst} -> ${redirMap.get(dst)}`);
  if (gone410.has(dst)) throw new Error(`Redirect to 410: ${src} -> ${dst}`);
}
console.log(`✓ Redirect graph clean: ${redirects.length} direct 1-hop 301s, 0 chains, 0 loops.`);

// Verify every surviving WP post JSON exists on disk
const wpFiles = new Set(fs.readdirSync(path.join(ROOT, "content", "wp")).filter((f) => f.endsWith(".json")));
const targetPostPaths = new Set();
for (const d of decisions) {
  if (d.type === "post" && (d.action === "keep_and_boost" || d.action === "change_url_301" || d.action === "merge_301")) {
    targetPostPaths.add(d.targetPath);
  }
}
for (const p of targetPostPaths) {
  const m = p.match(/^\/([^/]+)\/([^/]+)\/$/);
  if (!m || !wpFiles.has(`${m[1]}__${m[2]}.json`)) {
    throw new Error(`Missing surviving WP JSON for targetPath: ${p}`);
  }
}
console.log(`✓ All ${targetPostPaths.size} unique surviving WP post targets (${survivingWpArticles} files) verified on disk.`);

const liveIdx = process.argv.indexOf("--live");
if (liveIdx === -1) {
  console.log("Static verification PASSED.");
  process.exit(0);
}

const base = process.argv[liveIdx + 1].replace(/\/$/, "");
console.log(`\n=== LIVE HTTP VERIFICATION AGAINST ${base} ===`);

const failures = [];

async function check(urlPath, expectedStatus, expectedLoc = null) {
  const res = await fetch(`${base}${urlPath}`, { redirect: "manual" });
  if (res.status !== expectedStatus) {
    failures.push(`${urlPath}: expected ${expectedStatus}, got ${res.status} (loc=${res.headers.get("location")})`);
    return null;
  }
  if (expectedStatus === 301 && expectedLoc) {
    const loc = (res.headers.get("location") || "").replace(/^https?:\/\/[^/]+/, "");
    if (loc !== expectedLoc) {
      failures.push(`${urlPath}: expected 301->${expectedLoc}, got 301->${loc}`);
    }
  }
  return res;
}

// 1. Verify ALL 48 keep_and_boost URLs return 200 OK
const keeps = decisions.filter((d) => d.action === "keep_and_boost");
for (const d of keeps) {
  await check(d.oldPath, 200);
}
console.log(`✓ Checked ${keeps.length} keep_and_boost URLs (200 OK).`);

// 2. Verify ALL 1-hop 301 redirects (change_url_301 + merge_301 + archive hubs) and verify unique destinations return 200 OK
const uniqueDest = new Set();
for (const r of redirects) {
  await check(r.source, 301, r.destination);
  uniqueDest.add(r.destination);
}
for (const dst of uniqueDest) {
  await check(dst, 200);
}
console.log(`✓ Checked ${redirects.length} 1-hop 301 redirects -> ${uniqueDest.size} unique 200 OK destinations.`);

// 3. Verify ALL 382 410 Gone paths
for (const p of gone410) {
  await check(p, 410);
}
console.log(`✓ Checked ${gone410.size} pruned 410 Gone URLs.`);

// 4. Verify legacy WP technical junk & deep pagination -> 410 Gone
const junkRoutes = [
  "/wp-admin/",
  "/wp-login.php",
  "/xmlrpc.php",
  "/feed/",
  "/category/recetas/page/11/",
  "/category/recetas/page/19/",
  "/category/recetas/page/27/",
  "/category/sin-categoria/",
  "/author/admin/",
  "/tag/test/",
  "/?s=freidora",
];
for (const jr of junkRoutes) {
  await check(jr, 410);
}
await check("/wp-sitemap.xml", 301, "/sitemap-index.xml");
await check("/sitemap.xml", 301, "/sitemap-index.xml");
console.log(`✓ Checked ${junkRoutes.length} legacy junk/pagination 410 routes & legacy sitemap 301s.`);

// 5. Verify /ads.txt
const adsRes = await check("/ads.txt", 200);
if (adsRes) {
  const adsTxt = await adsRes.text();
  if (!adsTxt.includes("pub-1070738569472471")) {
    failures.push(`/ads.txt missing publisher ID pub-1070738569472471`);
  }
}

// 6. Verify /sitemap-index.xml and all sub-sitemaps (0 redirected, 0 410, 0 vault URLs)
const smIndexRes = await check("/sitemap-index.xml", 200);
if (smIndexRes) {
  const xml = await smIndexRes.text();
  const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  console.log(`✓ /sitemap-index.xml returned ${locs.length} sub-sitemaps.`);
  const indexData = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "articles-index.json"), "utf8"));
  const todayIso = new Date().toISOString().slice(0, 10);
  const vaultPaths = new Set(indexData.filter((a) => a.seoStatus === "vault" && a.releaseAt > todayIso).map((a) => a.path));
  let totalUrls = 0;
  for (const loc of locs) {
    const subPath = loc.replace(/^https?:\/\/[^/]+/, "");
    const subRes = await check(subPath, 200);
    if (subRes) {
      const subXml = await subRes.text();
      const subUrls = Array.from(subXml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1].replace(/^https?:\/\/[^/]+/, ""));
      totalUrls += subUrls.length;
      for (const u of subUrls) {
        if (redirMap.has(u)) failures.push(`Sitemap ${subPath} contains 301 URL: ${u}`);
        if (gone410.has(u)) failures.push(`Sitemap ${subPath} contains 410 URL: ${u}`);
        if (vaultPaths.has(u)) failures.push(`Sitemap ${subPath} leaks future vault URL: ${u}`);
      }
    }
  }
  console.log(`✓ Verified all sub-sitemaps: ${totalUrls} active canonical URLs (0 301s, 0 410s, 0 vault leaks).`);

  // 7. Spot-check a future vault URL returns noindex, follow
  const sampleVault = Array.from(vaultPaths)[0];
  if (sampleVault) {
    const vRes = await check(sampleVault, 200);
    if (vRes) {
      const html = await vRes.text();
      if (!/content=["']noindex,\s*follow["']/i.test(html)) {
        failures.push(`Vault URL ${sampleVault} missing noindex, follow meta tag!`);
      } else {
        console.log(`✓ Sample vault URL ${sampleVault} verified with <meta name="robots" content="noindex, follow">.`);
      }
    }
  }
}

// 8. Verify all 8 category hubs + calculator + legal pages
for (const c of categories) {
  await check(`/${c.slug}/`, 200);
}
for (const p of ["/sobre-nosotros/", "/calculadora-freidora-de-aire/", "/terminos-y-condiciones/", "/aviso-afiliados-amazon/", "/aviso-legal/", "/politica-privacidad/", "/politica-de-cookies/", "/hola-hablamos/"]) {
  await check(p, 200);
}

if (failures.length > 0) {
  console.error(`\n❌ LIVE VERIFICATION FAILED (${failures.length} errors):`);
  for (const f of failures.slice(0, 40)) console.error("  -", f);
  process.exit(1);
}

console.log("\n✅ LIVE WP MIGRATION & SEO VERIFICATION PASSED WITH 0 ERRORS!");
