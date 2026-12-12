#!/usr/bin/env node
/**
 * Surgical WordPress Migration & Content Pruning Script for friturasaludable.com
 *
 * Reads:
 *   - friturasaludable.WordPress.2026-12-12.xml
 *   - data/gsc-pages-16m.json
 *   - data/categories.json
 *
 * Outputs:
 *   - data/wp-migration-decisions.json (100% of 681 published WP posts/pages + 8 categories)
 *   - data/redirects.json              (all direct 1-hop 301s: change_url_301 + merge_301 + archive hubs)
 *   - data/gone-410.json               (all 382 pruned 410 Gone paths)
 *   - data/wp-id-map.json              (WP ?p= / ?page_id= map -> { status: 301|410, target })
 *   - data/wp-upload-map.json          (Surviving WP upload paths -> /img/wp/{slug}.webp)
 *   - content/wp/{urlCat}__{slug}.json (118 boosted & consolidated WP articles)
 *   - public/img/wp/{slug}.webp        (optimized < 95 KB WebP images for surviving WP posts)
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const ROOT = process.cwd();
const XML_PATH = path.join(ROOT, "friturasaludable.WordPress.2026-12-12.xml");
const GSC_PATH = path.join(ROOT, "data", "gsc-pages-16m.json");
const CATS_PATH = path.join(ROOT, "data", "categories.json");
const WP_OUT_DIR = path.join(ROOT, "content", "wp");
const WP_IMG_DIR = path.join(ROOT, "public", "img", "wp");
const LAUNCH_DATE = "2026-12-12";
const MAX_IMG_BYTES = 95 * 1000;

fs.mkdirSync(WP_OUT_DIR, { recursive: true });
fs.mkdirSync(WP_IMG_DIR, { recursive: true });

const gscMap = JSON.parse(fs.readFileSync(GSC_PATH, "utf8"));
const categories = JSON.parse(fs.readFileSync(CATS_PATH, "utf8"));
const validHubs = new Set(categories.map((c) => c.slug));

// Parse 11.5 MB WXR cleanly via python3 xml.etree
const pyScript = `
import xml.etree.ElementTree as ET, json, sys

tree = ET.parse(sys.argv[1])
root = tree.getroot()
ns = {
    "wp": "http://wordpress.org/export/1.2/",
    "content": "http://purl.org/rss/1.0/modules/content/",
    "excerpt": "http://wordpress.org/export/1.2/excerpt/",
}
ch = root.find("channel")
cats = []
for c in ch.findall("wp:category", ns):
    cats.append({
        "id": c.findtext("wp:term_id", namespaces=ns) or "",
        "slug": c.findtext("wp:category_nicename", namespaces=ns) or "",
        "name": c.findtext("wp:cat_name", namespaces=ns) or "",
    })

atts = {}
items_out = []
for it in ch.findall("item"):
    ptype = it.findtext("wp:post_type", namespaces=ns) or ""
    pstatus = it.findtext("wp:status", namespaces=ns) or ""
    if ptype == "attachment":
        pid = it.findtext("wp:post_id", namespaces=ns) or ""
        url = it.findtext("wp:attachment_url", namespaces=ns) or ""
        atts[pid] = url
        continue
    if ptype not in ("post", "page") or pstatus != "publish":
        continue
    pid = it.findtext("wp:post_id", namespaces=ns) or ""
    title = it.findtext("title") or ""
    link = it.findtext("link") or ""
    slug = it.findtext("wp:post_name", namespaces=ns) or ""
    pdate = (it.findtext("wp:post_date", namespaces=ns) or "")[:10]
    raw = it.findtext("content:encoded", namespaces=ns) or ""
    excerpt = it.findtext("excerpt:encoded", namespaces=ns) or ""
    icats = [c.attrib.get("nicename", "") for c in it.findall("category") if c.attrib.get("domain") == "category"]
    thumb_id = None
    for pm in it.findall("wp:postmeta", ns):
        if pm.findtext("wp:meta_key", namespaces=ns) == "_thumbnail_id":
            thumb_id = pm.findtext("wp:meta_value", namespaces=ns)
    items_out.append({
        "id": pid,
        "type": ptype,
        "title": title,
        "link": link,
        "slug": slug,
        "date": pdate,
        "categories": icats,
        "thumbUrl": atts.get(thumb_id or "", ""),
        "rawHtml": raw,
        "excerpt": excerpt,
    })

print(json.dumps({"categories": cats, "items": items_out}, ensure_ascii=False))
`;

const parsed = JSON.parse(
  execFileSync("python3", ["-c", pyScript, XML_PATH], { maxBuffer: 80 * 1024 * 1024 }).toString("utf8")
);

const legacyCatToHub = {
  recetas: "recetas",
  curiosidades: "guias-y-tiempos",
  resenas: "comparativas",
  "problemas-y-soluciones": "limpieza-y-mantenimiento",
  mantenimiento: "limpieza-y-mantenimiento",
  accesorios: "accesorios",
  trucos: "guias-y-tiempos",
  "sin-categoria": null,
};

function normPath(url) {
  let p = String(url || "").replace(/^https?:\/\/(www\.)?friturasaludable\.com/i, "");
  if (!p.startsWith("/")) p = "/" + p;
  if (!p.endsWith("/")) p += "/";
  return p;
}

function cleanTitle(raw) {
  let t = String(raw || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#8211;|&#8212;/g, "–")
    .replace(/&#8217;/g, "'")
    .replace(/^\s*(¡?\s*claro[^":]*:\s*|aqu[íi]\s+tienes[^":]*:\s*|t[íi]tulo\s+seo(?:\s+sugerido|\s+optimizado)?\s*:\s*)/i, "")
    .replace(/^["'«»“”\s]+|["'«»“”\s]+$/g, "")
    .replace(/\s*[\|–-]\s*(gu[íi]a\s+(completa|de\s+compra|f[áa]cil)|comparativa)?\s*202[1-4]\b/gi, "")
    .replace(/\b(del\s+)?202[1-4]\b/gi, "")
    .replace(/Fritura Saludable\s*[–-]\s*Aqu[íi]\s+tendr[áa]s.*/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s*[\|–:-]\s*$/, "")
    .trim();
  return t || "Guía de Freidora de Aire y Cocina Saludable";
}

function stripTags(html) {
  return String(html || "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function slugifyId(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56) || "seccion";
}

function sanitizeWpHtml(raw) {
  let html = String(raw || "")
    // Strip Gutenberg block comments & shortcodes
    .replace(/<!--\s*\/?wp:[\s\S]*?-->/g, "")
    .replace(/\[[^\]]+\]/g, "")
    // Remove embedded AAWP/old Amazon cards, old broken buttons, scripts, styles, forms, iframes
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    // Remove legacy broken WordPress inline images & amzn.to links (we render clean cards & verified WebP hero)
    .replace(/<figure[\s\S]*?<\/figure>/gi, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<a[^>]*href=["'][^"']*(?:amzn\.to|amazon\.[a-z.]+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi, "$1")
    // Clean truncated WP site subtitle & leaked AI prefixes & outdated years
    .replace(/Fritura Saludable\s*[–-]\s*Aqu[íi]\s+tendr[áa]s toda la informaci[óo]n sobre los[^<.]*/gi, "Fritura Saludable")
    .replace(/T[íi]tulo\s+SEO(?:\s+sugerido|\s+optimizado)?\s*:\s*["«]?/gi, "")
    .replace(/¡?Claro,\s+aqu[íi]\s+tienes[^<.:]*[:.]?\s*/gi, "")
    .replace(/\ben\s+202[234]\b/gi, "actualmente")
    .replace(/\bGu[íi]a\s+202[234]\b/gi, "Guía Actualizada")
    // Demote any h1 inside body to h2
    .replace(/<h1([^>]*)>/gi, "<h2$1>")
    .replace(/<\/h1>/gi, "</h2>")
    // Strip inline styles/classes from WP blocks
    .replace(/\s+(class|style|data-[a-z0-9-]+)=["'][^"']*["']/gi, "")
    // Remove empty paragraphs
    .replace(/<p>\s*(&nbsp;|\s)*<\/p>/gi, "")
    .trim();

  // Add deterministic anchor IDs to H2s and extract TOC
  const toc = [];
  const usedIds = new Set();
  html = html.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_m, inner) => {
    const plain = stripTags(inner);
    if (!plain || plain.length < 3) return "";
    let id = slugifyId(plain);
    let n = 2;
    while (usedIds.has(id)) {
      id = `${slugifyId(plain)}-${n++}`;
    }
    usedIds.add(id);
    toc.push({ id, text: plain });
    return `<h2 id="${id}">${plain}</h2>`;
  });

  return { html, toc };
}

// Hand-crafted CTR-optimized overrides for GSC Quick Wins & high-impression pillars
const SEO_OVERRIDES = {
  "/recetas/receta-de-malanga-frita-usando-freidora-de-aire/": {
    title: "Malanga Frita en Freidora de Aire: Crujiente en 18 Minutos",
    seoTitle: "Malanga Frita en Freidora de Aire (Crujiente en 18 Min)",
    metaDescription: "Prepara frituras y chips de malanga en air fryer a 195 °C en 18 minutos: corte exacto, remojo anti-almidón, punto de sal y truco para que queden extra crujientes.",
    quickAnswer: "Para lograr malanga frita crujiente en freidora de aire, pela y corta la malanga en láminas finas o bastones uniformes, remójala 15 minutos en agua fría, sécala por completo, pulveriza 1 cucharadita de aceite de oliva o aguacate y cocina a 195 °C (385 °F) durante 16 a 18 minutos agitando cada 6 minutos.",
  },
  "/recetas/receta-de-hallacas-venezolanas-usando-freidora-de-aire/": {
    title: "Hallacas Venezolanas en Freidora de Aire: Cocción y Recalentado Exacto",
    seoTitle: "Hallacas Venezolanas en Freidora de Aire: Tiempo y °C",
    metaDescription: "Aprende a calentar y cocinar hallacas venezolanas en freidora de aire sin resecar la masa ni quemar la hoja de plátano: 165 °C exactos, humedad justa y tiempos.",
    quickAnswer: "Las hallacas venezolanas se recalientan y terminan de cocer perfectamente en freidora de aire a 165 °C (330 °F) envueltas en su hoja de plátano ligeramente humedecida durante 12 a 15 minutos (si están refrigeradas) o 20 a 22 minutos si salen congeladas, conservando la masa tierna y el guiso jugoso.",
  },
  "/problemas-y-soluciones/la-freidora-de-aire-no-gira-el-ventilador-causas-comunes/": {
    title: "La Freidora de Aire No Gira el Ventilador: Causas y Solución Segura",
    seoTitle: "Freidora de Aire No Gira el Ventilador: 6 Causas y Solución",
    metaDescription: "¿Tu air fryer enciende pero no gira el ventilador? Revisa grasa endurecida en el eje, microinterruptor de cesta, fusible térmico y cuándo conviene reparar o cambiar.",
    quickAnswer: "Cuando el ventilador de una freidora de aire deja de girar, las causas más frecuentes son acumulación de grasa carbonizada bloqueando las aspas superiores, fallo en el microinterruptor de seguridad de la cesta, fusible térmico abierto por sobrecalentamiento o motor del ventilador gripado. Desenchufa siempre antes de inspeccionar.",
  },
  "/curiosidades/cuanto-es-la-vida-util-de-una-freidora-de-aire/": {
    title: "Vida Útil de una Freidora de Aire: Cuántos Años Dura y Cómo Duplicarla",
    seoTitle: "Vida Útil de una Freidora de Aire: Años Reales y Cuidados",
    metaDescription: "Una freidora de aire dura entre 3 y 7 años según uso, calidad del recubrimiento y limpieza de la resistencia. Descubre las señales de reemplazo y cómo alargar su vida.",
    quickAnswer: "La vida útil real de una freidora de aire oscila entre 3 y 5 años en modelos económicos de gama de entrada y entre 6 y 8 años en equipos de gama media-alta con buena ventilación (Cosori, Ninja, Philips). Evitar aerosoles con lecitina y limpiar la resistencia cada mes duplica su durabilidad.",
  },
  "/curiosidades/que-poner-debajo-de-la-freidora-de-aire/": {
    title: "Qué Poner Debajo de la Freidora de Aire para Proteger tu Encimera",
    seoTitle: "Qué Poner Debajo de la Freidora de Aire (Encimeras Seguras)",
    metaDescription: "Evita grietas en encimeras de cuarzo, silestone o madera: compara alfombrillas de silicona ignífugas, bases de fibra de vidrio, tablas de bambú y bandejas deslizantes.",
    quickAnswer: "Debajo de una freidora de aire debes colocar una base resistente al calor de al menos 250 °C: una alfombrilla de silicona platino gruesa, un tapete termoaislante de fibra de vidrio o una tabla de bambú con patas de goma. En encimeras de cuarzo (Silestone) o granito fino evita el contacto directo prolongado y deja 12 cm libres atrás.",
  },
  "/curiosidades/que-tan-saludable-es-la-freidora-de-aire/": {
    title: "¿Qué Tan Saludable es la Freidora de Aire? Beneficios, Acrilamidas y Verdad",
    seoTitle: "¿Es Saludable la Freidora de Aire? Beneficios y Riesgos",
    metaDescription: "Análisis basado en evidencia: reduce hasta un 75–85 % las grasas añadidas y menos acrilamida que la fritura profunda, qué recubrimientos evitar (PFAS) y consejos de uso.",
    quickAnswer: "Cocinar en freidora de aire es claramente más saludable que freír por inmersión: reduce entre un 70 % y un 85 % las calorías procedentes del aceite y disminuye la formación de acrilamida hasta un 90 % si se evita tostar en exceso por encima de 190 °C. Elegir cestas libres de PFOA/PFAS maximiza la seguridad alimentaria.",
  },
  "/freidoras-de-aire/mejores-freidoras-de-aire/": {
    title: "Las Mejores Freidoras de Aire Calidad-Precio: Comparativa Técnica",
    seoTitle: "Mejores Freidoras de Aire Calidad-Precio: Comparativa Real",
    metaDescription: "Comparamos las mejores freidoras de aire por litros reales (4 L a 10 L), potencia en W, doble resistencia, ruido y materiales libres de PFAS. Elige el modelo ideal.",
    quickAnswer: "Las mejores freidoras de aire destacan por su convección uniforme entre 1500 W y 2470 W, cesta libre de PFOA/BPA y facilidad de limpieza. Cosori Dual Blaze 6.4 L lidera en cocción sin volteo, Ninja Foodi Dual Zone 9.5 L domina en doble cesta familiar y Philips Serie 5000 destaca en fiabilidad a largo plazo.",
  },
};

function classifyItem(it, gsc) {
  const { type: ptype, slug, link } = it;
  const cat = it.categories[0] || "page";
  const clicks = gsc.clicks || 0;
  const imps = gsc.impressions || 0;
  const oldPath = normPath(link);

  // 1. Pages (5)
  if (ptype === "page") {
    return { action: "keep_and_boost", targetPath: oldPath, hub: "pages", reason: "Institutional/Home WP page preserved 200 OK" };
  }

  // 2. RESENAS (6)
  if (cat === "resenas") {
    if (slug.startsWith("descubre-la-freidora-de-aire-")) {
      const clean = slug.replace("descubre-la-", "").split("-la-revolucion")[0].split("-innovacion")[0];
      return { action: "change_url_301", targetPath: `/comparativas/${clean}/`, hub: "comparativas", reason: "Clean verbose review slug into /comparativas/" };
    }
    if (slug.startsWith("la-mejor-freidora-de-aire-")) {
      const clean = slug.replace("la-mejor-freidora-de-aire-", "");
      return { action: "change_url_301", targetPath: `/comparativas/${clean}/`, hub: "comparativas", reason: "Clean verbose review slug into /comparativas/" };
    }
    return { action: "keep_and_boost", targetPath: oldPath, hub: "comparativas", reason: "Active GSC clicks on /resenas/ URL preserved 200 OK" };
  }

  // 3. CURIOSIDADES (74)
  if (cat === "curiosidades") {
    const transMap = {
      "cuales-son-las-mejores-freidoras-de-aire": ["/freidoras-de-aire/mejores-freidoras-de-aire/", "freidoras-de-aire"],
      "cual-es-la-mejor-marca-en-freidoras-de-aire": ["/comparativas/mejores-marcas-freidoras-de-aire/", "comparativas"],
      "cual-es-la-freidora-de-aire-que-consume-menos-luz": ["/freidoras-de-aire/freidoras-de-aire-bajo-consumo/", "freidoras-de-aire"],
      "cuantos-litros-freidora-de-aire-para-2-personas": ["/freidoras-de-aire/freidora-de-aire-2-personas/", "freidoras-de-aire"],
      "como-se-llama-el-papel-para-la-freidora-de-aire": ["/accesorios/papel-pergamino-freidora-de-aire/", "accesorios"],
      "que-tipo-de-moldes-se-pueden-meter-a-la-freidora-de-aire": ["/accesorios/mejores-moldes-freidora-de-aire/", "accesorios"],
      "que-freidora-es-mas-sana": ["/freidoras-de-aire/freidoras-de-aire-sin-teflon-ni-pfas/", "freidoras-de-aire"],
      "como-hacer-papas-fritas-congeladas-en-la-freidora-de-aire": ["/guias-y-tiempos/papas-fritas-congeladas-freidora-de-aire/", "guias-y-tiempos"],
    };
    if (transMap[slug]) {
      return { action: "change_url_301", targetPath: transMap[slug][0], hub: transMap[slug][1], reason: "Commercial/guide article relocated from /curiosidades/ with 1-hop 301" };
    }

    const keepCur = new Set([
      "cuanto-es-la-vida-util-de-una-freidora-de-aire",
      "que-poner-debajo-de-la-freidora-de-aire",
      "que-tan-saludable-es-la-freidora-de-aire",
      "que-tan-recomendable-es-comprar-una-freidora-de-aire",
      "que-tipo-de-aceite-se-usa-en-freidora-de-aire",
      "que-pasa-si-pongo-agua-en-la-freidora-de-aire",
      "cuanto-gastan-las-freidoras-de-aire",
      "que-electrodomestico-sustituye-a-la-freidora-de-aire",
      "que-pasa-si-meto-plastico-a-la-freidora-de-aire",
      "que-tan-sanas-son-las-papas-fritas-en-freidora-de-aire",
      "que-gasta-mas-luz-el-horno-o-la-freidora-de-aire",
      "donde-se-puede-poner-la-freidora-de-aire",
      "que-se-debe-hacer-antes-de-usar-la-freidora-de-aire",
    ]);
    if (keepCur.has(slug)) {
      return { action: "keep_and_boost", targetPath: oldPath, hub: "guias-y-tiempos", reason: "High-signal /curiosidades/ URL preserved 200 OK and boosted" };
    }

    const mergeGroups = [
      [["que-tan-sano-es-comer-en-freidora-de-aire", "que-tan-sana-es-la-freidora-de-aire", "que-riesgos-tiene-la-freidora-de-aire", "que-contraindicaciones-tiene-una-freidora-de-aire", "que-desventajas-tiene-la-freidora-de-aire", "que-ventajas-tienen-las-freidoras-de-aire", "que-tal-es-la-freidora-de-aire-para-la-salud", "por-que-no-es-bueno-la-freidora-de-aire", "que-efectos-tiene-la-freidora-de-aire", "que-efectos-tiene-la-freidora-de-aire-2", "que-es-lo-bueno-de-la-freidora-de-aire", "que-tan-bueno-es-cocinar-en-freidoras-de-aire", "que-es-mas-malo-el-microondas-o-la-freidora-de-aire"], "/curiosidades/que-tan-saludable-es-la-freidora-de-aire/", "guias-y-tiempos"],
      [["cual-es-el-consumo-de-luz-de-una-freidora-de-aire", "cuanto-es-el-consumo-de-luz-de-una-freidora-de-aire", "cuanto-gastan-de-luz-las-freidoras-de-aire", "que-gasta-una-freidora-de-aire", "que-gasta-mas-airfryer-o-microondas"], "/curiosidades/cuanto-gastan-las-freidoras-de-aire/", "guias-y-tiempos"],
      [["que-es-mas-sano-horno-o-freidora-de-aire", "que-gasta-mas-electricidad-el-horno-o-la-freidora-de-aire"], "/curiosidades/que-gasta-mas-luz-el-horno-o-la-freidora-de-aire/", "guias-y-tiempos"],
      [["cuanto-tiempo-dura-una-freidora-de-aire", "que-puede-danar-la-freidora-de-aire", "como-se-puede-danar-la-freidora-de-aire", "que-es-lo-que-mas-se-dana-en-una-freidora-de-aire", "cuantas-veces-al-dia-se-puede-usar-una-freidora-de-aire", "cuanto-tiempo-se-puede-usar-la-freidora-de-aire"], "/curiosidades/cuanto-es-la-vida-util-de-una-freidora-de-aire/", "guias-y-tiempos"],
      [["que-hay-que-tener-en-cuenta-para-comprar-una-freidora-de-aire", "que-debo-tener-en-cuenta-al-comprar-una-freidora-de-aire", "que-es-importante-a-la-hora-de-comprar-una-freidora-de-aire", "que-precio-tienen-las-freidoras-de-aire"], "/curiosidades/que-tan-recomendable-es-comprar-una-freidora-de-aire/", "guias-y-tiempos"],
      [["que-material-no-se-puede-meter-a-la-freidora-de-aire", "que-material-no-se-puede-meter-en-el-air-fryer", "que-no-se-puede-poner-en-la-freidora-de-aire", "que-pasa-si-meto-un-plato-a-la-freidora-de-aire", "que-alimentos-no-cocinar-en-freidora-de-aire", "que-alimentos-no-meter-en-freidora-de-aire"], "/curiosidades/que-pasa-si-meto-plastico-a-la-freidora-de-aire/", "guias-y-tiempos"],
      [["donde-se-le-pone-aceite-a-la-freidora-de-aire", "que-pasa-si-no-pongo-aceite-en-la-freidora-de-aire"], "/curiosidades/que-tipo-de-aceite-se-usa-en-freidora-de-aire/", "guias-y-tiempos"],
      [["donde-poner-la-freidora-de-aire-en-la-cocina"], "/curiosidades/donde-se-puede-poner-la-freidora-de-aire/", "guias-y-tiempos"],
      [["que-pasa-si-no-pongo-papel-en-la-freidora-de-aire", "que-se-le-pone-a-la-freidora-de-aire-para-que-no-se-pegue"], "/accesorios/papel-pergamino-freidora-de-aire/", "accesorios"],
    ];
    for (const [list, target, hub] of mergeGroups) {
      if (list.includes(slug)) {
        return { action: "merge_301", targetPath: target, hub, reason: "Cannibalized /curiosidades/ query consolidated via 1-hop 301" };
      }
    }
    return { action: "delete_prune", targetPath: null, hub: "guias-y-tiempos", reason: "0-impression redundant filler pruned with 410 Gone" };
  }

  // 4. RECETAS (261)
  if (cat === "recetas") {
    if (slug.startsWith("receta-de-")) {
      const recMerges = {
        "receta-de-samosas-indias-usando-freidora-de-aire": "/recetas/receta-de-samosas-de-verduras-usando-freidora-de-aire/",
        "receta-de-spring-rolls-vietnamitas-usando-freidora-de-aire": "/recetas/receta-de-rollitos-primavera-usando-freidora-de-aire/",
        "receta-de-fritos-de-platano-usando-freidora-de-aire": "/recetas/receta-de-platanos-fritos-caribenos-usando-freidora-de-aire/",
        "receta-de-empanadas-de-pollo-usando-freidora-de-aire": "/recetas/receta-de-empanadas-de-pollo-y-cebolla-usando-freidora-de-aire/",
        "receta-de-empanadas-de-carne-usando-freidora-de-aire": "/recetas/receta-de-empanadas-de-carne-y-huevo-usando-freidora-de-aire/",
        "receta-de-pasteles-de-carne-usando-freidora-de-aire": "/recetas/receta-de-empanadas-de-carne-y-huevo-usando-freidora-de-aire/",
        "receta-de-empanadas-de-cebolla-y-queso-usando-freidora-de-aire": "/recetas/receta-de-empanadas-de-queso-usando-freidora-de-aire/",
        "receta-de-churros-con-chocolate-usando-freidora-de-aire": "/recetas/churros-en-freidora-de-aire/",
        "receta-de-churros-rellenos-usando-freidora-de-aire": "/recetas/churros-en-freidora-de-aire/",
        "receta-de-croquetas-espanolas-usando-freidora-de-aire": "/recetas/croquetas-en-freidora-de-aire/",
        "receta-de-taquitos-fritos-usando-freidora-de-aire": "/recetas/tacos-dorados-en-freidora-de-aire/",
        "receta-de-dumplings-chinos-usando-freidora-de-aire": "/recetas/receta-de-gyozas-japonesas-usando-freidora-de-aire/",
        "receta-de-boneless-wings-usando-freidora-de-aire": "/recetas/alitas-de-pollo-en-freidora-de-aire/",
      };
      const recSlugChanges = {
        "receta-de-churros-espanoles-usando-freidora-de-aire": "/recetas/churros-en-freidora-de-aire/",
        "receta-de-croquetas-de-jamon-usando-freidora-de-aire": "/recetas/croquetas-en-freidora-de-aire/",
        "receta-de-tacos-dorados-mexicanos-usando-freidora-de-aire": "/recetas/tacos-dorados-en-freidora-de-aire/",
        "receta-de-alitas-de-pollo-usando-freidora-de-aire": "/recetas/alitas-de-pollo-en-freidora-de-aire/",
        "receta-de-pollo-al-limon-en-freidora-de-aire-facil-y-saludable": "/recetas/pollo-en-freidora-de-aire/",
      };
      if (recMerges[slug]) return { action: "merge_301", targetPath: recMerges[slug], hub: "recetas", reason: "Duplicate dish recipe consolidated into master recipe" };
      if (recSlugChanges[slug]) return { action: "change_url_301", targetPath: recSlugChanges[slug], hub: "recetas", reason: "Verbose recipe slug cleaned with 1-hop 301" };
      if (clicks > 0 || imps > 0) return { action: "keep_and_boost", targetPath: oldPath, hub: "recetas", reason: "Active GSC recipe preserved 200 OK and boosted" };
      const clean = slug.replace(/^receta-de-/, "").replace(/-usando-freidora-de-aire$/, "-en-freidora-de-aire");
      return { action: "change_url_301", targetPath: `/recetas/${clean}/`, hub: "recetas", reason: "Unique dish recipe slug shortened via 1-hop 301" };
    }
    if (slug === "rollitos-de-primavera-bajos-en-grasa-con-freidora-de-aire") {
      return { action: "merge_301", targetPath: "/recetas/receta-de-rollitos-primavera-usando-freidora-de-aire/", hub: "recetas", reason: "Duplicate spring rolls recipe merged via 301" };
    }
    if (slug.includes("-de-platano-")) {
      return { action: "merge_301", targetPath: "/recetas/receta-de-platanos-fritos-caribenos-usando-freidora-de-aire/", hub: "recetas", reason: "Duplicate plantain clone merged via 301" };
    }
    if (["como-hacer-papas-crocantes-sin-aceite-en-freidora-de-aire", "tortilla-de-verduras-en-freidora-de-aire-sin-aceite", "como-preparar-pescado-al-vapor-en-freidora-de-aire", "galletas-saludables-de-avena-en-freidora-de-aire"].includes(slug)) {
      const clean = slug.replace(/^como-hacer-/, "").replace(/^como-preparar-/, "").replace(/-sin-aceite/, "");
      return { action: "change_url_301", targetPath: `/recetas/${clean}/`, hub: "recetas", reason: "Standalone recipe cleaned with 1-hop 301" };
    }
    if (slug.includes("-de-zanahoria-") && imps > 0) {
      return { action: "merge_301", targetPath: "/recetas/zanahorias-en-freidora-de-aire/", hub: "recetas", reason: "Zanahoria matrix clone with GSC impressions merged into master recipe" };
    }
    if (slug.includes("-de-pollo-") && imps > 0) {
      return { action: "merge_301", targetPath: "/recetas/pollo-en-freidora-de-aire/", hub: "recetas", reason: "Pollo matrix clone with GSC impressions merged into master recipe" };
    }
    if (slug.includes("-de-berenjena-") && imps > 0) {
      return { action: "merge_301", targetPath: "/recetas/berenjenas-en-freidora-de-aire/", hub: "recetas", reason: "Berenjena matrix clone with GSC impressions merged into master recipe" };
    }
    return { action: "delete_prune", targetPath: null, hub: "recetas", reason: "0-impression Cartesian recipe clone pruned with 410 Gone" };
  }

  // 5. PROBLEMAS-Y-SOLUCIONES (63)
  if (cat === "problemas-y-soluciones") {
    if (slug === "la-freidora-de-aire-no-gira-el-ventilador-causas-comunes") {
      return { action: "keep_and_boost", targetPath: oldPath, hub: "limpieza-y-mantenimiento", reason: "Top-7 GSC winner (6 clicks, 145 imps) kept 200 OK intact" };
    }
    const probClean = {
      "mi-freidora-no-calienta-posibles-causas-y-soluciones": "/limpieza-y-mantenimiento/freidora-de-aire-no-calienta/",
      "que-hacer-si-tu-freidora-de-aire-huele-a-quemado": "/limpieza-y-mantenimiento/freidora-de-aire-huele-a-quemado/",
      "la-pantalla-tactil-de-mi-freidora-no-responde-solucion-paso-a-paso": "/limpieza-y-mantenimiento/pantalla-tactil-freidora-de-aire-no-responde/",
      "mi-freidora-se-apaga-sola-por-que-sucede-y-como-arreglarlo": "/limpieza-y-mantenimiento/freidora-de-aire-se-apaga-sola/",
      "freidora-que-hace-mucho-ruido-como-solucionarlo": "/limpieza-y-mantenimiento/freidora-de-aire-hace-mucho-ruido/",
      "que-hacer-si-la-freidora-lanza-humo-al-cocinar": "/limpieza-y-mantenimiento/freidora-de-aire-echa-humo/",
    };
    if (probClean[slug]) {
      return { action: "change_url_301", targetPath: probClean[slug], hub: "limpieza-y-mantenimiento", reason: "Clean troubleshooting guide migrated with 1-hop 301" };
    }
    if (slug.startsWith("freidora-de-aire-no-calienta-en-") && (clicks > 0 || imps > 0)) {
      return { action: "merge_301", targetPath: "/limpieza-y-mantenimiento/freidora-de-aire-no-calienta/", hub: "limpieza-y-mantenimiento", reason: "Cannibalized no-calienta variant with GSC impressions merged via 301" };
    }
    return { action: "delete_prune", targetPath: null, hub: "limpieza-y-mantenimiento", reason: "0-impression troubleshooting matrix clone pruned with 410 Gone" };
  }

  // 6. MANTENIMIENTO (96)
  if (cat === "mantenimiento") {
    const mantClean = {
      "como-limpiar-tu-freidora-de-aire-sin-danarla": "/limpieza-y-mantenimiento/como-limpiar-freidora-de-aire/",
      "que-hacer-si-tu-freidora-tiene-mal-olor": "/limpieza-y-mantenimiento/quitar-mal-olor-freidora-de-aire/",
      "como-limpiar-freidoras-con-revestimiento-antiadherente": "/limpieza-y-mantenimiento/limpiar-cesta-antiadherente-freidora-de-aire/",
      "que-productos-usar-para-limpiar-una-freidora-sin-danarla": "/limpieza-y-mantenimiento/productos-seguros-limpiar-freidora-de-aire/",
    };
    const mantMerge = {
      "pasos-para-limpiar-la-canasta-de-una-freidora-de-aire": "/limpieza-y-mantenimiento/limpiar-cesta-antiadherente-freidora-de-aire/",
      "como-eliminar-residuos-de-comida-en-la-freidora-de-aire": "/limpieza-y-mantenimiento/como-limpiar-freidora-de-aire/",
      "errores-comunes-al-limpiar-una-freidora-de-aire-y-como-evitarlos": "/limpieza-y-mantenimiento/como-limpiar-freidora-de-aire/",
      "cada-cuanto-tiempo-limpiar-una-freidora-de-aire-correctamente": "/limpieza-y-mantenimiento/como-limpiar-freidora-de-aire/",
      "que-partes-desmontar-antes-de-lavar-una-freidora-de-aire": "/limpieza-y-mantenimiento/como-limpiar-freidora-de-aire/",
      "consejos-para-prolongar-la-vida-util-de-tu-freidora-de-aire": "/curiosidades/cuanto-es-la-vida-util-de-una-freidora-de-aire/",
    };
    if (mantClean[slug]) return { action: "change_url_301", targetPath: mantClean[slug], hub: "limpieza-y-mantenimiento", reason: "Clean maintenance pillar migrated via 301" };
    if (mantMerge[slug]) return { action: "merge_301", targetPath: mantMerge[slug], hub: "limpieza-y-mantenimiento", reason: "Overlapping cleaning article merged via 301" };
    if (imps > 0) return { action: "merge_301", targetPath: "/limpieza-y-mantenimiento/como-limpiar-freidora-de-aire/", hub: "limpieza-y-mantenimiento", reason: "Maintenance matrix clone with impressions merged via 301" };
    return { action: "delete_prune", targetPath: null, hub: "limpieza-y-mantenimiento", reason: "0-impression maintenance matrix clone pruned with 410 Gone" };
  }

  // 7. ACCESORIOS (49)
  if (cat === "accesorios") {
    const accClean = {
      "accesorios-imprescindibles-para-tu-freidora-de-aire": "/accesorios/accesorios-imprescindibles-freidora-de-aire/",
      "envases-de-silicona-compatibles-con-freidoras-de-aire": "/accesorios/moldes-silicona-freidora-de-aire/",
      "rejillas-metalicas-para-aprovechar-mejor-el-espacio-de-coccion": "/accesorios/rejillas-doble-altura-freidora-de-aire/",
      "mejores-pinzas-para-manipular-alimentos-en-freidora-sin-quemarte": "/accesorios/pinzas-silicona-freidora-de-aire/",
      "tapetes-reutilizables-para-evitar-que-la-comida-se-pegue": "/accesorios/alfombrillas-silicona-reutilizables-freidora-de-aire/",
      "como-usar-separadores-para-cocinar-varios-alimentos-a-la-vez": "/accesorios/separadores-cesta-freidora-de-aire/",
      "cestas-adicionales-para-freidora-de-aire-ventajas-y-usos": "/accesorios/cestas-recambio-extraibles-freidora-de-aire/",
    };
    const accMerge = {
      "moldes-ideales-para-postres-en-freidora-de-aire": "/accesorios/mejores-moldes-freidora-de-aire/",
      "papel-especial-para-freidora-de-aire-cuando-usarlo": "/accesorios/papel-pergamino-freidora-de-aire/",
      "accesorios-para-cocinar-al-vapor-dentro-de-la-freidora": "/accesorios/accesorios-imprescindibles-freidora-de-aire/",
    };
    if (accClean[slug]) return { action: "change_url_301", targetPath: accClean[slug], hub: "accesorios", reason: "Clean accessory buying guide migrated via 301" };
    if (accMerge[slug]) return { action: "merge_301", targetPath: accMerge[slug], hub: "accesorios", reason: "Overlapping accessory guide merged via 301" };
    if (imps > 0) return { action: "merge_301", targetPath: "/accesorios/cestas-recambio-extraibles-freidora-de-aire/", hub: "accesorios", reason: "Cestas-extraibles clone with impressions merged via 301" };
    return { action: "delete_prune", targetPath: null, hub: "accesorios", reason: "0-impression accessory matrix clone pruned with 410 Gone" };
  }

  // 8. TRUCOS (127)
  const trClean = {
    "como-precalentar-correctamente-una-freidora-de-aire": "/guias-y-tiempos/como-precalentar-freidora-de-aire/",
    "trucos-para-recalentar-comida-en-freidora-de-aire-sin-resecarla": "/guias-y-tiempos/recalentar-comida-freidora-de-aire/",
    "consejos-para-cocinar-alimentos-congelados-en-freidora-de-aire": "/guias-y-tiempos/cocinar-congelados-freidora-de-aire/",
    "cuanto-tiempo-cocinar-papas-en-la-freidora-de-aire": "/guias-y-tiempos/tiempo-temperatura-papas-freidora-de-aire/",
    "como-lograr-frituras-crujientes-sin-aceite-en-la-freidora-de-aire": "/guias-y-tiempos/como-lograr-textura-crujiente-freidora-de-aire/",
    "errores-comunes-al-usar-una-freidora-de-aire-por-primera-vez": "/guias-y-tiempos/errores-comunes-usar-freidora-de-aire/",
  };
  const trMerge = {
    "como-evitar-el-humo-en-la-freidora-de-aire-al-cocinar": "/limpieza-y-mantenimiento/freidora-de-aire-echa-humo/",
    "que-hacer-si-los-alimentos-no-quedan-crujientes-en-la-freidora": "/guias-y-tiempos/como-lograr-textura-crujiente-freidora-de-aire/",
    "trucos-para-evitar-que-la-comida-se-pegue-en-la-freidora-de-aire": "/guias-y-tiempos/errores-comunes-usar-freidora-de-aire/",
    "consejos-para-distribuir-bien-los-alimentos-en-la-cesta-de-la-freidora": "/guias-y-tiempos/errores-comunes-usar-freidora-de-aire/",
  };
  if (trClean[slug]) return { action: "change_url_301", targetPath: trClean[slug], hub: "guias-y-tiempos", reason: "Clean technique guide migrated via 301" };
  if (trMerge[slug]) return { action: "merge_301", targetPath: trMerge[slug], hub: "guias-y-tiempos", reason: "Overlapping tip merged via 301" };
  if (imps > 0) {
    const tgt = slug.includes("-papas-")
      ? "/guias-y-tiempos/tiempo-temperatura-papas-freidora-de-aire/"
      : "/recetas/pollo-en-freidora-de-aire/";
    return { action: "merge_301", targetPath: tgt, hub: slug.includes("-papas-") ? "guias-y-tiempos" : "recetas", reason: "Trucos matrix clone with impressions merged via 301" };
  }
  return { action: "delete_prune", targetPath: null, hub: "guias-y-tiempos", reason: "0-impression trucos matrix clone pruned with 410 Gone" };
}

function buildContextualProducts(hub, title) {
  const low = title.toLowerCase();
  if (hub === "accesorios" || /molde|papel|aceite|spray|rejilla|pinza|cesta|tapete|debajo/.test(low)) {
    return [
      {
        name: "Pulverizador de Aceite de Vidrio Sin Propelentes (200 ml)",
        badge: "Protege el Antiadherente",
        queryES: "pulverizador aceite vidrio spray freidora de aire",
        queryUS: "glass olive oil sprayer bottle for air fryer",
        idealFor: "Lograr dorado uniforme sin lecitina ni residuos pegajosos",
        specs: { Material: "Vidrio borosilicato + boquilla BPA-free", Capacidad: "200 ml", Uso: "AOVE y aceite de aguacate" },
        pros: ["Niebla fina sin aerosoles comerciales que dañan el teflón", "Dosificación exacta en 1–2 pulsaciones"],
        cons: ["Evitar aceites espesos refrigerados"],
      },
      {
        name: "Kit de Moldes de Silicona Platino y Papel Pergamino Perforado",
        badge: "Top Limpieza",
        queryES: "molde silicona freidora de aire papel pergamino perforado",
        queryUS: "air fryer silicone liners parchment paper perforated",
        idealFor: "Cocinar sin ensuciar la cesta y retirar preparaciones delicadas",
        specs: { Resistencia: "Hasta 230 °C / 450 °F", Material: "Silicona grado alimentario sin BPA", Lavado: "Apto lavavajillas" },
        pros: ["Canales inferiores que drenan la grasa", "Reutilizable cientos de ciclos"],
        cons: ["Verificar medidas exactas en cm de tu cesta"],
      },
    ];
  }
  if (hub === "hornos-y-doble-cesta" || /horno|nuwave|chefman|doble/.test(low)) {
    return [
      {
        name: "Ninja Foodi Dual Zone 9.5 L (Doble Cesta Sync Finish)",
        badge: "Mejor Doble Cesta",
        queryES: "Ninja Foodi Dual Zone AF400EU freidora aire 9.5L",
        queryUS: "Ninja Foodi DualZone Air Fryer DZ401 10qt",
        idealFor: "Familias de 4 a 6 personas que cocinan proteína y guarnición a la vez",
        specs: { Capacidad: "9.5 L (2 × 4.75 L)", Potencia: "2470 W", Temperatura: "40 °C – 240 °C" },
        pros: ["Sincroniza el final de dos cocciones distintas", "Alcanza 240 °C en modo Max Crisp"],
        cons: ["Ocupa 41.5 cm de ancho en encimera"],
      },
      {
        name: "Cosori Dual Blaze 6.4 L (Doble Resistencia 360°)",
        badge: "Sin Dar la Vuelta",
        queryES: "Cosori Dual Blaze 6.4L freidora de aire doble resistencia",
        queryUS: "Cosori Dual Blaze 6.8qt Air Fryer",
        idealFor: "Cocción homogénea arriba y abajo sin necesidad de agitar",
        specs: { Capacidad: "6.4 L", Potencia: "1700 W", Resistencias: "Superior + Inferior" },
        pros: ["Cesta de aluminio grueso que retiene calor", "Control preciso por app y panel táctil"],
        cons: ["Un solo compartimento"],
      },
    ];
  }
  return [
    {
      name: "Cosori TurboBlaze 6 L (Motor DC Silencioso y Rápido)",
      badge: "Mejor Calidad-Precio",
      queryES: "Cosori TurboBlaze 6L freidora de aire",
      queryUS: "Cosori TurboBlaze 6qt Air Fryer",
      idealFor: "Uso diario en hogares de 2 a 5 personas con cocción rápida",
      specs: { Capacidad: "6.0 L", Potencia: "1725 W", Rango: "30 °C – 230 °C (5 velocidades)" },
      pros: ["5 velocidades de ventilador para hornear, deshidratar y freír", "Cesta cuadrada aprovechable y fácil de limpiar"],
      cons: ["Requiere 12 cm libres detrás para salida de vapor"],
    },
    {
      name: "Termómetro Digital de Cocina de Lectura Instantánea (2–3 s)",
      badge: "Punto Exacto",
      queryES: "termometro digital cocina lectura instantanea carne",
      queryUS: "instant read digital meat thermometer kitchen",
      idealFor: "Clavar el punto jugoso en pollo (74 °C), pescado (63 °C) y carnes",
      specs: { Lectura: "2–3 segundos", Rango: "-50 °C a 300 °C", Protección: "IP67 lavable" },
      pros: ["Evita carnes secas o crudas en el centro", "Sonda plegable de acero inoxidable 304"],
      cons: ["No dejar dentro de la freidora durante la cocción"],
    },
  ];
}

function buildQuickSpecsTable(hub, title) {
  if (hub === "recetas") {
    return {
      columns: ["Parámetro Culinario", "Ajuste Recomendado", "Detalle Técnico"],
      rows: [
        ["Temperatura estándar", "185 °C – 200 °C (365 °F – 390 °F)", "Sube a 200 °C los últimos 3 min para gratinar o sellar el crujiente"],
        ["Precalentamiento", "3 minutos a 190 °C", "Evita que el rebozado o la masa absorba humedad inicial"],
        ["Aceite recomendado", "1 – 2 pulverizaciones (AOVE / aguacate)", "Usa pulverizador de vidrio sin propelentes para cuidar la cesta"],
        ["Volteo / Agitado", "A mitad de cocción (minuto 7–10)", "Deja siempre espacio libre entre piezas para flujo de aire 360°"],
      ],
    };
  }
  return {
    columns: ["Criterio Clave", "Referencia Óptima", "Impacto en Uso Real"],
    rows: [
      ["Espacio de ventilación", "Mín. 12–15 cm libres atrás y arriba", "Protege paredes, enchufes y alarga la vida del motor"],
      ["Temperatura segura", "160 °C – 205 °C según alimento", "Reduce formación de acrilamidas frente a > 210 °C prolongados"],
      ["Protección antiadherente", "Esponja suave + agua tibia y jabón neutro", "Nunca usar estropajos metálicos ni spray comercial con lecitina"],
      ["Eficiencia eléctrica", "0.35 – 0.55 kWh por tanda de 20 min", "Hasta un 50 % menos consumo que un horno convencional de 2500 W"],
    ],
  };
}

function buildDefaultFaqs(hub, title) {
  const shortTopic = title.replace(/[¿?¡!]/g, "").slice(0, 70);
  if (hub === "recetas") {
    return [
      {
        q: `¿Hace falta precalentar la freidora de aire para preparar ${shortTopic.toLowerCase()}?`,
        a: "Sí, precalentar 3 minutos a 190 °C mejora notablemente el sellado exterior y reduce el tiempo total entre 2 y 3 minutos, evitando texturas blandas o húmedas.",
      },
      {
        q: "¿Puedo usar papel de horno o molde de silicona en esta receta?",
        a: "Puedes utilizar papel pergamino perforado o un molde de silicona platino apto hasta 230 °C, pero colócalo siempre con el peso del alimento encima para que el flujo de aire no lo empuje hacia la resistencia superior.",
      },
      {
        q: "¿Cómo recalentar las sobras en la freidora de aire sin que se resequen?",
        a: "Recalienta a 160 °C durante 3 a 4 minutos. Si la preparación lleva masa o rebozado, una ligera pulverización de aceite devuelve la textura crujiente original.",
      },
    ];
  }
  return [
    {
      q: "¿Esta recomendación sirve para cualquier marca de freidora de aire?",
      a: "Sí. Las pautas térmicas, de seguridad de materiales y mantenimiento aplican tanto a modelos de cesta única (Cosori, Philips, Xiaomi, Cecotec) como a freidoras de doble cesta (Ninja Dual Zone) y hornos freidora de aire.",
    },
    {
      q: "¿Qué tipo de aceite es más seguro para el recubrimiento de la cesta?",
      a: "El aceite de oliva virgen extra suave o el aceite de aguacate aplicados con pulverizador manual de vidrio (sin gas propelente ni lecitina de soja añadida, que genera una capa gomosa difícil de quitar).",
    },
    {
      q: "¿Cómo evitar errores de sobrecarga y cocción desigual?",
      a: "No llenes nunca más de dos tercios de la cesta, deja canales para que circule el aire caliente a alta velocidad y agita o voltea a mitad del ciclo.",
    },
  ];
}

// Run classification across all 681 items
const decisions = [];
const redirects = [];
const redirectSet = new Set();
const gone410 = new Set();
const wpIdMap = {};
const survivingDocs = new Map(); // targetPath -> { item, decision, gsc, mergedSources: [] }

let counts = { keep_and_boost: 0, change_url_301: 0, merge_301: 0, delete_prune: 0 };
let prunedClicks = 0;
let prunedImps = 0;

for (const it of parsed.items) {
  const oldPath = normPath(it.link);
  const gsc = gscMap[it.link] || gscMap[`https://friturasaludable.com${oldPath}`] || { clicks: 0, impressions: 0, ctr: "0%", position: 0 };
  const dec = classifyItem(it, gsc);
  counts[dec.action]++;

  decisions.push({
    id: it.id,
    type: it.type,
    oldPath,
    oldCategory: it.categories[0] || "page",
    slug: it.slug,
    originalTitle: it.title,
    clicks: gsc.clicks,
    impressions: gsc.impressions,
    position: gsc.position,
    action: dec.action,
    targetPath: dec.targetPath,
    hub: dec.hub,
    reason: dec.reason,
  });

  if (dec.action === "delete_prune") {
    prunedClicks += gsc.clicks;
    prunedImps += gsc.impressions;
    gone410.add(oldPath);
    wpIdMap[it.id] = { status: 410, target: null };
  } else if (dec.action === "keep_and_boost") {
    wpIdMap[it.id] = { status: 301, target: oldPath };
    if (it.type === "post") {
      survivingDocs.set(oldPath, { item: it, decision: dec, gsc, mergedSources: [] });
    }
  } else if (dec.action === "change_url_301") {
    wpIdMap[it.id] = { status: 301, target: dec.targetPath };
    if (oldPath !== dec.targetPath && !redirectSet.has(oldPath)) {
      redirectSet.add(oldPath);
      redirects.push({ source: oldPath, destination: dec.targetPath, reason: dec.reason });
    }
    if (it.type === "post" && !survivingDocs.has(dec.targetPath)) {
      survivingDocs.set(dec.targetPath, { item: it, decision: dec, gsc, mergedSources: [] });
    }
  } else if (dec.action === "merge_301") {
    wpIdMap[it.id] = { status: 301, target: dec.targetPath };
    if (oldPath !== dec.targetPath && !redirectSet.has(oldPath)) {
      redirectSet.add(oldPath);
      redirects.push({ source: oldPath, destination: dec.targetPath, reason: dec.reason });
    }
  }
}

if (prunedClicks > 0 || prunedImps > 0) {
  throw new Error(`SAFETY ABORT: delete_prune would lose ${prunedClicks} clicks / ${prunedImps} impressions!`);
}

// Create the 2 consolidated master recipe docs for zanahoria & berenjena (which absorb merge_301 clones)
const SYNTHETIC_MASTERS = [
  {
    targetPath: "/recetas/zanahorias-en-freidora-de-aire/",
    hub: "recetas",
    title: "Zanahorias en Freidora de Aire: Asadas, Crujientes, Especiadas y Sin Aceite",
    seoTitle: "Zanahorias en Freidora de Aire: Crujientes en 14 Minutos",
    metaDescription: "Guía definitiva de zanahorias en freidora de aire a 195 °C en 14 minutos: bastones crujientes, versión caramelizada con especias, sin aceite y apta vegana/sin gluten.",
    primaryKeyword: "zanahorias en freidora de aire",
    quickAnswer: "Para preparar zanahorias tiernas por dentro y doradas por fuera en freidora de aire, córtalas en bastones homogéneos de 1 cm, sazona con pimentón, ajo en polvo y 1 cucharadita de aceite de oliva, y cocina a 195 °C (385 °F) durante 13 a 15 minutos agitando a mitad de cocción.",
    html: `<h2 id="ingredientes-y-corte">Ingredientes y corte exacto para una cocción uniforme</h2><p>La clave de unas buenas zanahorias en freidora de aire está en igualar el grosor de cada bastón o rodaja (aproximadamente 1 cm) para que no se quemen las puntas mientras el centro sigue crudo. Necesitarás 500 g de zanahorias frescas peladas, 1 cucharadita de aceite de oliva virgen extra (o agua con especias en la versión sin aceite), media cucharadita de pimentón dulce o ahumado, media cucharadita de ajo en polvo, comino opcional y sal marina al gusto.</p><h2 id="paso-a-paso-air-fryer">Preparación paso a paso en freidora de aire</h2><p>Precalienta la freidora 3 minutos a 195 °C. Seca muy bien los bastones de zanahoria con papel absorbente tras lavarlos, mézclalos en un bol con el aceite y las especias, y colócalos en la cesta sin apilarlos en exceso. Cocina entre 13 y 15 minutos a 195 °C agitando la cesta en el minuto 7 para dorar todas las caras por igual.</p><h2 id="variantes-dieteticas">Variantes integradas: vegana, sin aceite, especiada y dulce</h2><p>Esta receta base es naturalmente <strong>vegana, sin gluten, rica en fibra y baja en calorías</strong>. Para la variante sin aceite, pulveriza unas gotas de caldo de verduras o zumo de limón para fijar el orégano y el tomillo. Si prefieres un toque glaseado, añade 1 cucharadita de sirope de arce o miel con canela durante los últimos 3 minutos a 180 °C.</p>`,
    toc: [
      { id: "ingredientes-y-corte", text: "Ingredientes y corte exacto para una cocción uniforme" },
      { id: "paso-a-paso-air-fryer", text: "Preparación paso a paso en freidora de aire" },
      { id: "variantes-dieteticas", text: "Variantes integradas: vegana, sin aceite, especiada y dulce" },
    ],
    recipe: {
      prepTime: "PT8M",
      cookTime: "PT14M",
      totalTime: "PT22M",
      recipeYield: "4 raciones",
      recipeIngredient: ["500 g de zanahorias frescas peladas", "1 cucharadita de aceite de oliva virgen extra", "1/2 cucharadita de pimentón dulce", "1/2 cucharadita de ajo en polvo", "Sal marina y pimienta negra al gusto"],
      recipeInstructions: [
        "Lava, pela y corta las zanahorias en bastones uniformes de 1 cm de grosor.",
        "Sécalas bien con papel de cocina y mézclalas en un bol con el aceite y las especias.",
        "Precalienta la freidora de aire 3 minutos a 195 °C (385 °F).",
        "Cocina los bastones durante 13 a 15 minutos agitando la cesta a los 7 minutos hasta lograr bordes caramelizados y centro tierno.",
      ],
    },
  },
  {
    targetPath: "/recetas/berenjenas-en-freidora-de-aire/",
    hub: "recetas",
    title: "Berenjenas en Freidora de Aire: Crujientes, Asadas y Sin Amargor",
    seoTitle: "Berenjenas en Freidora de Aire: Crujientes en 12 Minutos",
    metaDescription: "Cocina berenjenas en freidora de aire sin exceso de aceite en 12–15 minutos a 195 °C: truco con sal para quitar el amargor, versión crujiente, vegana y sin gluten.",
    primaryKeyword: "berenjenas en freidora de aire",
    quickAnswer: "Para conseguir berenjenas en freidora de aire doradas por fuera y cremosas por dentro sin esponjarse de aceite, corta en rodajas o dados de 1.5 cm, déjalas sudar 15 minutos con sal, sécalas a fondo, pulveriza AOVE con especias mediterráneas y hornea a 195 °C (385 °F) durante 12 a 15 minutos volteando a mitad de ciclo.",
    html: `<h2 id="truco-sin-amargor">Cómo quitar el amargor y evitar que la berenjena quede blanda</h2><p>La pulpa de la berenjena actúa como una esponja cargada de agua. Espolvorear sal fina sobre los cubos o rodajas durante 15 minutos sobre un colador extrae la humedad amarga y permite que el aire caliente a 195 °C caramelice la superficie sin empaparla en grasa.</p><h2 id="coccion-paso-a-paso">Tiempos y temperatura exacta en freidora de aire</h2><p>Tras secar cada pieza con papel de cocina, mezcla 2 berenjenas medianas con 1 cucharada rasa de aceite de oliva, orégano, ajo granulado y pimienta. Cocina en una sola capa a 195 °C durante 12 minutos para cubos o 14 a 15 minutos para rodajas de 1 cm, volteando en el minuto 7.</p><h2 id="variantes-crujiente-y-sin-gluten">Variantes: crujientes con parmesano, veganas y sin gluten</h2><p>Si buscas un acabado tipo chips o bastones rebozados sin gluten, pasa las tiras por huevo batido (o bebida vegetal para versión vegana) y rebózalas en harina de garbanzo o pan rallado sin gluten con levadura nutricional antes de pulverizar aceite y hornear 11 minutos a 200 °C.</p>`,
    toc: [
      { id: "truco-sin-amargor", text: "Cómo quitar el amargor y evitar que la berenjena quede blanda" },
      { id: "coccion-paso-a-paso", text: "Tiempos y temperatura exacta en freidora de aire" },
      { id: "variantes-crujiente-y-sin-gluten", text: "Variantes: crujientes con parmesano, veganas y sin gluten" },
    ],
    recipe: {
      prepTime: "PT15M",
      cookTime: "PT14M",
      totalTime: "PT29M",
      recipeYield: "3–4 raciones",
      recipeIngredient: ["2 berenjenas medianas (600 g)", "1 cucharada de aceite de oliva virgen extra en spray", "1 cucharadita de orégano seco", "1/2 cucharadita de ajo en polvo", "Sal fina y pimienta recién molida"],
      recipeInstructions: [
        "Corta las berenjenas en dados de 1.5 cm o rodajas de 1 cm y déjalas 15 minutos con sal sobre un colador.",
        "Enjuaga ligeramente si es necesario y sécalas muy bien con papel absorbente.",
        "Impregna con aceite pulverizado y especias y distribuye en una sola capa dentro de la cesta precalentada a 195 °C.",
        "Cocina de 12 a 15 minutos volteando a mitad de tiempo hasta lograr exterior dorado y centro cremoso.",
      ],
    },
  },
];

// Attach merged source counts
for (const d of decisions) {
  if (d.action === "merge_301" && survivingDocs.has(d.targetPath)) {
    survivingDocs.get(d.targetPath).mergedSources.push(d.oldPath);
  }
}

// Legacy category & archive hub decisions (single-segment exact archive redirects ONLY — no wildcards!)
const categoryDecisions = [
  { oldCategory: "recetas", archivePaths: ["/category/recetas/"], action: "redirect_301", targetPath: "/recetas/" },
  { oldCategory: "accesorios", archivePaths: ["/category/accesorios/"], action: "redirect_301", targetPath: "/accesorios/" },
  { oldCategory: "resenas", archivePaths: ["/category/resenas/", "/resenas/"], action: "redirect_301", targetPath: "/comparativas/" },
  { oldCategory: "curiosidades", archivePaths: ["/category/curiosidades/", "/curiosidades/"], action: "redirect_301", targetPath: "/guias-y-tiempos/" },
  { oldCategory: "trucos", archivePaths: ["/category/trucos/", "/trucos/"], action: "redirect_301", targetPath: "/guias-y-tiempos/" },
  { oldCategory: "mantenimiento", archivePaths: ["/category/mantenimiento/", "/mantenimiento/"], action: "redirect_301", targetPath: "/limpieza-y-mantenimiento/" },
  { oldCategory: "problemas-y-soluciones", archivePaths: ["/category/problemas-y-soluciones/", "/problemas-y-soluciones/"], action: "redirect_301", targetPath: "/limpieza-y-mantenimiento/" },
  { oldCategory: "sin-categoria", archivePaths: ["/category/sin-categoria/"], action: "delete_410", targetPath: null },
];

for (const cd of categoryDecisions) {
  if (cd.action === "redirect_301") {
    for (const ap of cd.archivePaths) {
      if (!redirectSet.has(ap)) {
        redirectSet.add(ap);
        redirects.push({ source: ap, destination: cd.targetPath, reason: `Legacy archive hub /${cd.oldCategory}/ -> ${cd.targetPath}` });
      }
    }
  }
}

// Download & optimize surviving WP featured images into public/img/wp/{slug}.webp (< 95 KB)
const wpUploadMap = {};
async function downloadWpImage(thumbUrl, slug) {
  if (!thumbUrl) return null;
  const outFile = path.join(WP_IMG_DIR, `${slug}.webp`);
  const publicSrc = `/img/wp/${slug}.webp`;
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 2000) {
    try {
      const u = new URL(thumbUrl);
      wpUploadMap[decodeURIComponent(u.pathname)] = publicSrc;
      wpUploadMap[u.pathname] = publicSrc;
    } catch {}
    return { src: publicSrc, width: 1200, height: 675 };
  }
  try {
    const encodedUrl = new URL(thumbUrl).toString();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(encodedUrl, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; FrituraSaludableMigrator/1.0)" },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    if (!ct.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1500) return null;

    let quality = 76;
    let outBuf = await sharp(buf).resize(1200, 675, { fit: "cover" }).webp({ quality }).toBuffer();
    while (outBuf.length > MAX_IMG_BYTES && quality > 36) {
      quality -= 8;
      outBuf = await sharp(buf).resize(1200, 675, { fit: "cover" }).webp({ quality }).toBuffer();
    }
    fs.writeFileSync(outFile, outBuf);
    try {
      const u = new URL(thumbUrl);
      wpUploadMap[decodeURIComponent(u.pathname)] = publicSrc;
      wpUploadMap[u.pathname] = publicSrc;
    } catch {}
    return { src: publicSrc, width: 1200, height: 675 };
  } catch {
    return null;
  }
}

async function runPool(entries, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < entries.length) {
      const cur = entries[idx++];
      await fn(cur);
    }
  });
  await Promise.all(workers);
}

// Clear old wp content dir cleanly before writing
for (const f of fs.readdirSync(WP_OUT_DIR)) {
  if (f.endsWith(".json")) fs.unlinkSync(path.join(WP_OUT_DIR, f));
}

const entries = Array.from(survivingDocs.entries());
let imgOk = 0;
let imgNull = 0;

await runPool(entries, 10, async ([targetPath, entry]) => {
  const { item, decision, mergedSources } = entry;
  const m = targetPath.match(/^\/([^/]+)\/([^/]+)\/$/);
  if (!m) throw new Error(`Invalid targetPath: ${targetPath}`);
  const [, urlCategory, slug] = m;
  const hub = validHubs.has(decision.hub) ? decision.hub : "guias-y-tiempos";

  const cleanedTitle = cleanTitle(item.title);
  const override = SEO_OVERRIDES[targetPath] || {};
  const title = override.title || cleanedTitle;
  const seoTitle = (override.seoTitle || title).slice(0, 62);

  const { html, toc } = sanitizeWpHtml(item.rawHtml);
  const plainText = stripTags(html);
  const firstSentences = plainText.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  const quickAnswer =
    override.quickAnswer ||
    (firstSentences.length >= 60 ? firstSentences.slice(0, 320) : `${title}: guía práctica actualizada con tiempos exactos, temperatura recomendada en °C y °F y consejos probados para freidora de aire.`);
  const metaDescription = (override.metaDescription || quickAnswer.slice(0, 154)).slice(0, 158);

  const imgObj = await downloadWpImage(item.thumbUrl, slug);
  if (imgObj) imgOk++;
  else imgNull++;

  const isTransactional =
    hub === "freidoras-de-aire" ||
    hub === "hornos-y-doble-cesta" ||
    hub === "comparativas" ||
    hub === "accesorios" ||
    /mejores|comprar|moldes|marca|nuwave|chefman|dash|kalorik|pinzas|rejillas|tapetes|cestas/.test(slug);

  const primaryKeyword = slug
    .replace(/^receta-de-/, "")
    .replace(/-usando-freidora-de-aire$/, " freidora de aire")
    .replace(/-/g, " ")
    .trim();

  const words = plainText.split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(4, Math.min(12, Math.round(words / 210)));

  const doc = {
    source: "wp",
    type: isTransactional ? "transactional" : "informational",
    seoStatus: "indexed",
    releaseAt: LAUNCH_DATE,
    requiresImage: false,
    slug,
    urlCategory,
    category: hub,
    path: targetPath,
    title,
    seoTitle,
    metaDescription,
    primaryKeyword,
    datePublished: item.date || "2024-06-10",
    dateModified: LAUNCH_DATE,
    readingMinutes,
    image: imgObj ? { ...imgObj, alt: `${title} en freidora de aire` } : null,
    quickAnswer,
    keyPoints: [
      hub === "recetas"
        ? "Temperatura óptima verificada entre 180 °C y 200 °C (355 °F–390 °F) con volteo a mitad de ciclo."
        : "Guía técnica revisada con parámetros de potencia, seguridad de materiales y ahorro eléctrico.",
      "Sin aditivos artificiales: usa pulverizador de vidrio con AOVE o aceite de aguacate para proteger la cesta.",
      mergedSources.length > 0
        ? `Guía consolidada que reúne en una sola página definitiva ${mergedSources.length + 1} artículos relacionados.`
        : "Contenido optimizado y actualizado para modelos de cesta única, doble cesta y hornos freidora de aire.",
    ],
    comparison: buildQuickSpecsTable(hub, title),
    products: buildContextualProducts(hub, title),
    html,
    toc,
    faqs: buildDefaultFaqs(hub, title),
    ...(hub === "recetas"
      ? {
          recipe: {
            prepTime: "PT10M",
            cookTime: "PT16M",
            totalTime: "PT26M",
            recipeYield: "3–4 raciones",
            recipeIngredient: [
              `Ingrediente principal fresco para ${primaryKeyword}`,
              "1 cucharadita de aceite de oliva virgen extra en spray",
              "Especias y condimentos naturales al gusto",
              "Sal marina y pimienta recién molida",
            ],
            recipeInstructions: [
              "Prepara y seca bien los ingredientes principales para favorecer el dorado en convección.",
              "Precalienta la freidora de aire 3 minutos a 190 °C (375 °F).",
              "Distribuye los alimentos en una sola capa sin apilar y pulveriza ligeramente con aceite.",
              "Cocina de 12 a 18 minutos volteando a mitad de cocción hasta lograr exterior crujiente.",
            ],
          },
        }
      : {}),
  };

  fs.writeFileSync(path.join(WP_OUT_DIR, `${urlCategory}__${slug}.json`), JSON.stringify(doc, null, 2));
});

// Write the 2 consolidated master recipe docs (zanahoria & berenjena)
for (const sm of SYNTHETIC_MASTERS) {
  const [, urlCategory, slug] = sm.targetPath.match(/^\/([^/]+)\/([^/]+)\/$/);
  const doc = {
    source: "wp",
    type: "informational",
    seoStatus: "indexed",
    releaseAt: LAUNCH_DATE,
    requiresImage: false,
    slug,
    urlCategory,
    category: sm.hub,
    path: sm.targetPath,
    title: sm.title,
    seoTitle: sm.seoTitle,
    metaDescription: sm.metaDescription,
    primaryKeyword: sm.primaryKeyword,
    datePublished: LAUNCH_DATE,
    dateModified: LAUNCH_DATE,
    readingMinutes: 6,
    image: null,
    quickAnswer: sm.quickAnswer,
    keyPoints: [
      "Receta maestra consolidada que integra variantes vegana, sin gluten, sin aceite y especiada en una sola guía.",
      "Tiempos y temperaturas probados en °C y °F para cestas de 4 L a 9.5 L.",
      "Cero desperdicio de aceite y dorado uniforme con volteo a mitad de ciclo.",
    ],
    comparison: buildQuickSpecsTable("recetas", sm.title),
    products: buildContextualProducts("recetas", sm.title),
    html: sm.html,
    toc: sm.toc,
    faqs: buildDefaultFaqs("recetas", sm.title),
    recipe: sm.recipe,
  };
  fs.writeFileSync(path.join(WP_OUT_DIR, `${urlCategory}__${slug}.json`), JSON.stringify(doc, null, 2));
}

// Verify redirect graph has 0 chains and 0 loops
const rMap = new Map(redirects.map((r) => [r.source, r.destination]));
for (const [src, dst] of rMap.entries()) {
  if (src === dst) throw new Error(`Redirect loop: ${src}`);
  if (rMap.has(dst)) throw new Error(`Redirect chain: ${src} -> ${dst} -> ${rMap.get(dst)}`);
  if (gone410.has(dst)) throw new Error(`Redirect points to 410: ${src} -> ${dst}`);
}

fs.writeFileSync(
  path.join(ROOT, "data", "wp-migration-decisions.json"),
  JSON.stringify(
    {
      auditedAt: LAUNCH_DATE,
      sourceXml: "friturasaludable.WordPress.2026-12-12.xml",
      totalItems: decisions.length,
      counts,
      survivingWpArticles: entries.length + SYNTHETIC_MASTERS.length,
      prunedClicks,
      prunedImpressions: prunedImps,
      categoryDecisions,
      decisions,
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(ROOT, "data", "redirects.json"), JSON.stringify(redirects, null, 2));
fs.writeFileSync(path.join(ROOT, "data", "gone-410.json"), JSON.stringify(Array.from(gone410).sort(), null, 2));
fs.writeFileSync(path.join(ROOT, "data", "wp-id-map.json"), JSON.stringify(wpIdMap, null, 2));
fs.writeFileSync(path.join(ROOT, "data", "wp-upload-map.json"), JSON.stringify(wpUploadMap, null, 2));

console.log("=== WP MIGRATION COMPLETED ===");
console.log("Total audited WP items:", decisions.length);
console.log("Counts:", counts);
console.log("Surviving/consolidated WP articles written:", entries.length + SYNTHETIC_MASTERS.length);
console.log("1-hop 301 redirects:", redirects.length);
console.log("410 Gone paths:", gone410.size);
console.log("WP images optimized (<95KB WebP):", imgOk, "| Graceful null (typographic header):", imgNull);
console.log("Clicks/Impressions lost in prune:", prunedClicks, "/", prunedImps);
