#!/usr/bin/env node
/**
 * ISR Vault CLI Manager for friturasaludable.com
 *
 * Usage:
 *   node scripts/manage_vault.mjs status
 *   node scripts/manage_vault.mjs release --count 10
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");
const INDEX_PATH = path.join(ROOT, "data", "articles-index.json");
const today = new Date().toISOString().slice(0, 10);

const cmd = process.argv[2] || "status";

if (cmd === "status") {
  const index = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : [];
  const wp = index.filter((a) => a.source === "wp");
  const nw = index.filter((a) => a.source === "new");
  const activeNow = index.filter((a) => a.seoStatus === "indexed" || a.releaseAt <= today);
  const lockedVault = index.filter((a) => a.seoStatus === "vault" && a.releaseAt > today);
  const byMonth = {};
  for (const a of lockedVault) {
    const ym = a.releaseAt.slice(0, 7);
    byMonth[ym] = (byMonth[ym] || 0) + 1;
  }
  console.log("=== FRITURASALUDABLE.COM — ISR VAULT STATUS ===");
  console.log(`Reference date: ${today}`);
  console.log(`Total indexed/created on disk: ${index.length} (${wp.length} WP + ${nw.length} new)`);
  console.log(`Active NOW (200 OK + index,follow + sitemap): ${activeNow.length} (${wp.length} WP + ${activeNow.length - wp.length} new)`);
  console.log(`Locked in Vault (noindex,follow until releaseAt): ${lockedVault.length}`);
  if (lockedVault.length > 0) {
    const dates = lockedVault.map((a) => a.releaseAt).sort();
    console.log(`Drip window: ${dates[0]} -> ${dates[dates.length - 1]}`);
    console.log("Monthly vault release forecast:", byMonth);
  }
  if (fs.existsSync(PLAN_PATH)) {
    const plan = fs.readFileSync(PLAN_PATH, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
    const completed = plan.filter((p) => p.status === "completed").length;
    console.log(`SEO Plan progress: ${completed}/${plan.length} completed.`);
  }
  process.exit(0);
}

if (cmd === "release") {
  const countIdx = process.argv.indexOf("--count");
  const count = countIdx !== -1 ? Number(process.argv[countIdx + 1]) : 5;
  if (!Number.isInteger(count) || count <= 0) {
    throw new Error("Specify valid --count N (positive integer)");
  }
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  const locked = index
    .filter((a) => a.seoStatus === "vault" && a.releaseAt > today)
    .sort((a, b) => a.releaseAt.localeCompare(b.releaseAt))
    .slice(0, count);

  const releasedSlugs = new Set();
  for (const entry of locked) {
    const fp = path.join(ROOT, entry.file);
    const doc = JSON.parse(fs.readFileSync(fp, "utf8"));
    doc.seoStatus = "indexed";
    doc.releaseAt = today;
    doc.datePublished = today;
    doc.dateModified = today;
    fs.writeFileSync(fp, JSON.stringify(doc, null, 2));
    releasedSlugs.add(doc.slug);
  }

  if (fs.existsSync(PLAN_PATH)) {
    const lines = fs.readFileSync(PLAN_PATH, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
    for (const item of lines) {
      if (releasedSlugs.has(item.slug)) {
        item.seoStatus = "indexed";
        item.releaseAt = today;
      }
    }
    fs.writeFileSync(PLAN_PATH, lines.map((x) => JSON.stringify(x)).join("\n") + "\n");
  }

  execFileSync("node", [path.join(ROOT, "scripts", "build-index.mjs")], { stdio: "inherit" });
  console.log(`Released ${releasedSlugs.size} articles immediately to ${today}.`);
  process.exit(0);
}

console.error("Unknown command. Use: status | release --count N");
process.exit(1);
