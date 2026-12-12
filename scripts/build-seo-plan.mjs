#!/usr/bin/env node
/**
 * Builds data/seo-plan.json (JSONL — 1,600 lines total):
 *   - 800 transactional + 800 informational
 *   - 0% slug / primaryKeyword cannibalization against the 118 surviving WP articles or within the 1,600 items
 *   - EXACTLY 20 flagship transactional items marked requiresImage: true (all Day-1 indexed)
 *   - 320 Day-1 "indexed" items (20% = 160 transactional + 160 informational, releaseAt: "2026-12-12")
 *   - 1,280 "vault" items (80% = 640 transactional + 640 informational) dripped uniformly day-by-day
 *     at 160/30-day cycle ([5,5,6] pattern -> 240 days: 2026-12-13..2027-08-09)
 *     in strict Round-Robin across the 8 silos and alternating transactional <-> informational.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const WP_DIR = path.join(ROOT, "content", "wp");
const OUT_PLAN = path.join(ROOT, "data", "seo-plan.json");
const LAUNCH_DATE = "2026-12-12";

function normKey(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

// Load surviving WP slugs & keywords to enforce 0% cannibalization
const usedSlugs = new Set();
const usedKeywords = new Set();
for (const f of fs.readdirSync(WP_DIR).filter((x) => x.endsWith(".json"))) {
  const doc = JSON.parse(fs.readFileSync(path.join(WP_DIR, f), "utf8"));
  usedSlugs.add(doc.slug);
  usedKeywords.add(normKey(doc.primaryKeyword || doc.slug));
}

const TARGETS = {
  "freidoras-de-aire": { T: 165, I: 45, img: 6 },
  "hornos-y-doble-cesta": { T: 135, I: 45, img: 4 },
  comparativas: { T: 175, I: 30, img: 4 },
  accesorios: { T: 165, I: 55, img: 4 },
  "coccion-saludable": { T: 110, I: 40, img: 2 },
  "guias-y-tiempos": { T: 20, I: 260, img: 0 },
  "limpieza-y-mantenimiento": { T: 15, I: 145, img: 0 },
  recetas: { T: 15, I: 180, img: 0 },
};

const buckets = {};
for (const cat of Object.keys(TARGETS)) {
  buckets[cat] = { T: [], I: [] };
}

function addItem(category, type, title, primaryKeyword, slugInput, extra = {}) {
  const slug = slugify(slugInput || primaryKeyword);
  const nk = normKey(primaryKeyword);
  if (!slug || usedSlugs.has(slug) || usedKeywords.has(nk)) return false;
  const targetCount = type === "transactional" ? TARGETS[category].T : TARGETS[category].I;
  const arr = type === "transactional" ? buckets[category].T : buckets[category].I;
  if (arr.length >= targetCount) return false;

  usedSlugs.add(slug);
  usedKeywords.add(nk);
  arr.push({
    slug,
    category,
    path: `/${category}/${slug}/`,
    type,
    title,
    primaryKeyword,
    requiresImage: Boolean(extra.requiresImage),
    imagePrompt: extra.imagePrompt || null,
    meta: extra.meta || {},
    status: "pending",
  });
  return true;
}

// =========================================================================
// 20 FLAGSHIP TRANSACTIONAL ITEMS WITH requiresImage: true (EXACTLY 20)
// =========================================================================
const FLAGSHIP_20 = [
  // freidoras-de-aire (6)
  ["freidoras-de-aire", "Mejores Freidoras de Aire de Cristal Sin Teflón ni PFAS: Comparativa Real", "mejores freidoras de aire de cristal sin teflon", "freidoras-de-aire-cristal-sin-teflon", "Modern transparent borosilicate glass basket air fryer filled with golden crispy sweet potato wedges resting on a bright white marble kitchen countertop"],
  ["freidoras-de-aire", "Mejores Freidoras de Aire de Acero Inoxidable 304 Sin Plástico Interior", "mejores freidoras de aire de acero inoxidable", "freidoras-de-aire-acero-inoxidable", "Sleek brushed stainless steel air fryer with a metal perforated cooking basket showing roasted golden chicken wings on a warm oak countertop"],
  ["freidoras-de-aire", "Mejores Freidoras de Aire Familiares XXL de 8 a 10 Litros para 5–7 Personas", "mejores freidoras de aire familiares xxl 8 10 litros", "freidoras-de-aire-familiares-xxl-8-10-litros", "Large matte black family-sized XXL air fryer with open square basket loaded with crispy golden fries and herbs on a sunlit stone counter"],
  ["freidoras-de-aire", "Mejores Freidoras de Aire Compactas de 2 a 3.5 Litros para 1 o 2 Personas", "mejores freidoras de aire compactas 2 a 3.5 litros", "freidoras-de-aire-compactas-2-3-5-litros", "Compact cream-beige countertop air fryer sized for a small apartment kitchen next to fresh rosemary and ceramic bowls in natural light"],
  ["freidoras-de-aire", "Mejores Freidoras de Aire con Cesta de Cerámica Antirrayas Libre de PTFE", "mejores freidoras de aire cesta ceramica libre ptfe", "freidoras-de-aire-cesta-ceramica-sin-ptfe", "Modern matte graphite air fryer with a glossy ceramic-coated non-stick drawer filled with roasted Mediterranean vegetables on a quartz counter"],
  ["freidoras-de-aire", "Mejores Freidoras de Aire Silenciosas de Menos de 55 dB con Motor DC", "mejores freidoras de aire silenciosas motor dc", "freidoras-de-aire-silenciosas-motor-dc", "Minimalist matte charcoal air fryer with clean curved body sitting neatly on a calm Scandinavian light wood kitchen counter"],

  // hornos-y-doble-cesta (4)
  ["hornos-y-doble-cesta", "Mejores Freidoras de Aire de Doble Cesta (Dual Zone) con Sync Finish", "mejores freidoras de aire doble cesta dual zone", "freidoras-de-aire-doble-cesta-dual-zone", "Wide dual-basket air fryer with two side-by-side pulled drawers, one holding crispy salmon fillets and the other roasted broccoli and potatoes on a bright counter"],
  ["hornos-y-doble-cesta", "Mejores Hornos Freidora de Aire de 12 a 25 Litros con Rostizador y Bandejas", "mejores hornos freidora de aire 12 a 25 litros", "hornos-freidora-de-aire-12-25-litros", "Brushed stainless steel countertop air fryer toaster oven with French glass doors revealing three racks of roasted chicken and crisp vegetables"],
  ["hornos-y-doble-cesta", "Mejores Freidoras de Aire de Doble Cesta Vertical Apilada para Encimeras Pequeñas", "mejores freidoras de aire doble cesta vertical apilada", "freidoras-de-aire-doble-cesta-vertical", "Slim vertical stacked double-drawer air fryer saving counter space next to tiled backsplash with crispy wings and wedges visible"],
  ["hornos-y-doble-cesta", "Mejores Freidoras de Aire con Doble Resistencia Superior e Inferior (Sin Voltear)", "mejores freidoras de aire doble resistencia superior inferior", "freidoras-de-aire-doble-resistencia", "Modern dark slate air fryer with pulled square drawer showing evenly browned crispy potatoes and glazed chicken thighs on a clean kitchen island"],

  // comparativas (4)
  ["comparativas", "Cosori vs Ninja: Comparativa Definitiva de Potencia, Materiales y Ruido", "cosori vs ninja freidora de aire", "cosori-vs-ninja-freidora-de-aire", "Two contemporary countertop air fryers side by side on a sunlit terrazzo kitchen counter, one single wide basket and one dual drawer, no logos or text"],
  ["comparativas", "Cecotec Cecofry vs Cosori: ¿Cuál Conviene Más en Calidad-Precio?", "cecotec vs cosori freidora de aire", "cecotec-vs-cosori-freidora-de-aire", "Comparison setup of two modern black and stainless air fryers on a warm Spanish kitchen counter with freshly cooked golden croquettes and peppers"],
  ["comparativas", "Philips Airfryer vs Cosori: Durabilidad, Cesta y Rendimiento Real", "philips vs cosori freidora de aire", "philips-vs-cosori-freidora-de-aire", "Two premium matte-finish air fryers placed beside ceramic serving plates with crispy baked potatoes and fresh thyme on a bright marble counter"],
  ["comparativas", "Xiaomi Smart Air Fryer vs Cecotec Cecofry: Comparativa de Gama Media", "xiaomi vs cecotec freidora de aire", "xiaomi-vs-cecotec-freidora-de-aire", "Sleek white minimalist cylindrical air fryer beside a matte black square air fryer on a sunlit modern wooden kitchen countertop"],

  // accesorios (4)
  ["accesorios", "Mejores Pulverizadores de Aceite de Vidrio en Spray para Freidora de Aire", "mejores pulverizadores aceite vidrio freidora de aire", "pulverizadores-aceite-vidrio-freidora-de-aire", "Clear borosilicate glass olive oil mister spray bottle filled with golden extra virgin olive oil beside fresh olives and an air fryer basket on a stone counter"],
  ["accesorios", "Mejores Kits Completos de Accesorios para Freidora de Aire (4 L a 10 L)", "mejores kits accesorios freidora de aire", "kits-accesorios-freidora-de-aire", "Neatly arranged flat-lay of air fryer kitchen accessories on warm light oak: platinum silicone basket liner, stainless steel double rack, skewers, silicone tongs and perforated parchment rounds"],
  ["accesorios", "Mejores Termómetros Digitales de Cocina de Lectura Instantánea para Air Fryer", "mejores termometros digitales cocina lectura instantanea", "termometros-digitales-lectura-instantanea", "Sleek folding stainless-steel probe kitchen thermometer resting on a walnut cutting board next to a juicy seared chicken breast and air fryer basket"],
  ["accesorios", "Mejores Alfombrillas y Bases Termoaislantes para Poner Debajo de la Freidora", "mejores bases termoaislantes debajo freidora de aire", "bases-termoaislantes-debajo-freidora-de-aire", "Thick heat-resistant matte grey silicone countertop protector mat positioned neatly beneath a modern air fryer on a white quartz kitchen surface"],

  // coccion-saludable (2)
  ["coccion-saludable", "Mejores Sartenes de Cerámica y Acero Sin PFAS ni PFOA para Cocinar con Poco Aceite", "mejores sartenes ceramica acero sin pfas", "sartenes-ceramica-acero-sin-pfas", "Two pristine light-cream ceramic coated skillets and a tri-ply stainless steel frying pan arranged on a bright wooden kitchen island with fresh vegetables"],
  ["coccion-saludable", "Mejores Parrillas Eléctricas Sin Humo para Interior con Función Air Fryer", "mejores parrillas electricas sin humo interior", "parrillas-electricas-sin-humo-interior", "Sleek stainless steel indoor smokeless electric countertop grill open to show seared salmon fillets and char-marked asparagus in natural morning light"],
];

for (const [cat, title, kw, slug, imgPrompt] of FLAGSHIP_20) {
  const ok = addItem(cat, "transactional", title, kw, slug, { requiresImage: true, imagePrompt: imgPrompt });
  if (!ok) throw new Error(`Flagship 20 item collided: ${slug}`);
}

// =========================================================================
// 1. FREIDORAS DE AIRE (T: 165, I: 45)
// =========================================================================
const LITERS = [
  ["1-5-litros", "1.5 litros", "1 persona o estudiante"],
  ["2-litros", "2 litros", "1 persona en cocina mini"],
  ["2-5-litros", "2.5 litros", "1 o 2 personas"],
  ["3-litros", "3 litros", "parejas con poco espacio"],
  ["3-5-litros", "3.5 litros", "2 personas uso diario"],
  ["4-litros", "4 litros", "2 a 3 personas"],
  ["4-5-litros", "4.5 litros", "3 personas"],
  ["5-litros", "5 litros", "3 a 4 personas"],
  ["5-5-litros", "5.5 litros", "familias de 3 a 4 personas"],
  ["6-litros", "6 litros", "4 personas"],
  ["6-5-litros", "6.5 litros", "4 a 5 personas"],
  ["7-litros", "7 litros", "familias de 4 a 5 personas"],
  ["7-5-litros", "7.5 litros", "5 personas"],
  ["8-litros", "8 litros", "familias numerosas de 5 a 6 personas"],
  ["9-litros", "9 litros", "familias de 6 personas"],
  ["10-litros", "10 litros", "familias grandes y batch cooking"],
  ["11-litros", "11 litros", "horneado y pollo entero grande"],
  ["12-litros", "12 litros", "uso familiar intensivo"],
];
for (const [ls, lname, who] of LITERS) {
  addItem("freidoras-de-aire", "transactional", `Mejores Freidoras de Aire de ${lname}: Comparativa para ${who}`, `mejores freidoras de aire ${lname}`, `mejores-freidoras-de-aire-${ls}`, { meta: { liters: lname, who } });
  addItem("freidoras-de-aire", "transactional", `Freidoras de Aire de ${lname} Calidad-Precio: Modelos Recomendados`, `freidora de aire ${lname} calidad precio`, `freidora-de-aire-${ls}-calidad-precio`, { meta: { liters: lname, who } });
}

const BUDGETS = [
  ["menos-de-50-euros", "menos de 50 €", "presupuesto ajustado"],
  ["menos-de-70-euros", "menos de 70 €", "gama entrada solvente"],
  ["menos-de-100-euros", "menos de 100 €", "mejor relación calidad-precio"],
  ["menos-de-150-euros", "menos de 150 €", "gama media avanzada"],
  ["menos-de-200-euros", "menos de 200 €", "gama alta familiar"],
  ["premium-mas-de-200-euros", "gama premium (+200 €)", "prestaciones profesionales"],
  ["menos-de-60-dolares", "menos de 60 USD", "oferta económica en Amazon USA"],
  ["menos-de-100-dolares", "menos de 100 USD", "top ventas USA y Latam"],
  ["menos-de-150-dolares", "menos de 150 USD", "gama media-alta USA"],
  ["baratas-y-buenas", "baratas y buenas", "ahorro sin sacrificar potencia"],
];
for (const [bs, bname, bdesc] of BUDGETS) {
  addItem("freidoras-de-aire", "transactional", `Mejores Freidoras de Aire por ${bname}: Selección ${bdesc}`, `mejores freidoras de aire ${bname}`, `freidoras-de-aire-${bs}`, { meta: { budget: bname } });
}

const SPECIAL_SPECS_T = [
  ["freidoras-de-aire-con-ventana-y-luz-interior", "Mejores Freidoras de Aire con Ventana y Luz Interior para Ver la Cocción", "freidora de aire con ventana y luz interior"],
  ["freidoras-de-aire-con-wifi-y-app", "Mejores Freidoras de Aire con WiFi y App Móvil: Control Remoto Real", "freidora de aire con wifi y app"],
  ["freidoras-de-aire-con-funcion-vapor", "Mejores Freidoras de Aire con Función Vapor para Carnes y Masas Jugosas", "freidora de aire con funcion vapor"],
  ["freidoras-de-aire-con-sonda-termometro-integrada", "Mejores Freidoras de Aire con Sonda Termómetro Integrada para Punto Exacto", "freidora de aire con sonda termometro"],
  ["freidoras-de-aire-con-funcion-deshidratador", "Mejores Freidoras de Aire con Función Deshidratador (30 °C–80 °C)", "freidora de aire con funcion deshidratador"],
  ["freidoras-de-aire-con-funcion-fermentar-yogur", "Mejores Freidoras de Aire con Baja Temperatura para Fermentar Pan y Yogur", "freidora de aire funcion fermentar yogur"],
  ["freidoras-de-aire-con-pala-removedora-automatica", "Mejores Freidoras de Aire con Pala Removedora Automática Sin Agitar", "freidora de aire pala removedora automatica"],
  ["freidoras-de-aire-con-plancha-grill-integrada", "Mejores Freidoras de Aire con Plancha Grill Integrada para Marcar Carnes", "freidora de aire con plancha grill"],
  ["freidoras-de-aire-220-240-grados-max-crisp", "Mejores Freidoras de Aire que Alcanzan 230–240 °C (Modo Max Crisp)", "freidora de aire 230 240 grados"],
  ["freidoras-de-aire-blancas-diseno-cocina", "Mejores Freidoras de Aire Blancas: Estética Limpia y Rendimiento", "mejores freidoras de aire blancas"],
  ["freidoras-de-aire-retro-vintage", "Mejores Freidoras de Aire Estilo Retro y Vintage para Encimeras", "freidoras de aire estilo retro vintage"],
  ["freidoras-de-aire-analogicas-rueda-manual", "Mejores Freidoras de Aire Analógicas con Rueda Manual (Sin Pantallas)", "freidora de aire analogica rueda manual"],
  ["freidoras-de-aire-digitales-pantalla-tactil-inclinada", "Mejores Freidoras de Aire Digitales con Panel Táctil Inclinado", "freidora de aire pantalla tactil inclinada"],
  ["freidoras-de-aire-para-1-persona", "Mejores Freidoras de Aire para 1 Persona: Litros, Potencia y Modelos", "mejor freidora de aire 1 persona"],
  ["freidoras-de-aire-para-3-personas", "Mejores Freidoras de Aire para 3 Personas: Capacidad y Comparativa", "mejor freidora de aire 3 personas"],
  ["freidoras-de-aire-para-4-personas", "Mejores Freidoras de Aire para 4 Personas: ¿5.5 L, 6 L o Doble Cesta?", "mejor freidora de aire 4 personas"],
  ["freidoras-de-aire-para-5-o-6-personas", "Mejores Freidoras de Aire para 5 o 6 Personas: Modelos XXL Probados", "mejor freidora de aire 5 6 personas"],
  ["freidoras-de-aire-para-personas-mayores", "Mejores Freidoras de Aire Fáciles de Usar para Personas Mayores", "freidora de aire facil personas mayores"],
  ["freidoras-de-aire-para-estudiantes-piso-compartido", "Mejores Freidoras de Aire para Estudiantes y Pisos Pequeños", "freidora de aire para estudiantes"],
  ["freidoras-de-aire-para-autocaravana-camper-baja-potencia", "Mejores Freidoras de Aire de Baja Potencia (900–1200 W) para Camper y Autocaravana", "freidora de aire baja potencia camper"],
  ["freidoras-de-aire-para-hacer-pollo-asado-entero", "Mejores Freidoras de Aire donde Cabe un Pollo Entero de 1.5 a 2 kg", "freidora de aire para pollo entero"],
  ["freidoras-de-aire-para-reposteria-y-bizcochos", "Mejores Freidoras de Aire para Repostería, Bizcochos y Pan Casero", "freidora de aire para reposteria y bizcochos"],
  ["freidoras-de-aire-para-batch-cooking-semanal", "Mejores Freidoras de Aire para Batch Cooking Semanal y Tuppers", "freidora de aire batch cooking"],
  ["freidoras-de-aire-para-dieta-fitness-proteina", "Mejores Freidoras de Aire para Dieta Fitness y Meal Prep Alto en Proteína", "freidora de aire dieta fitness"],
  ["freidoras-de-aire-para-celiacos-sin-contaminacion", "Mejores Freidoras de Aire Fáciles de Desmontar para Hogares Celíacos", "freidora de aire celiacos sin gluten"],
  ["freidoras-de-aire-cesta-cuadrada-vs-redonda-modelos", "Mejores Freidoras de Aire con Cesta Cuadrada Aprovechable", "freidora de aire cesta cuadrada"],
  ["freidoras-de-aire-sin-bpa-ni-pfoa-certificadas", "Mejores Freidoras de Aire Libres de BPA, PFOA y PFAS Certificadas", "freidora de aire libre bpa pfoa pfas"],
  ["freidoras-de-aire-aptas-lavavajillas-facil-limpieza", "Mejores Freidoras de Aire con Cesta 100 % Apta para Lavavajillas", "freidora de aire apta lavavajillas"],
  ["freidoras-de-aire-1200w-1400w-eficientes", "Mejores Freidoras de Aire de 1200 W a 1400 W para Cocinas con Baja Potencia Contratada", "freidora de aire 1200w 1400w"],
  ["freidoras-de-aire-1700w-2000w-alta-potencia", "Mejores Freidoras de Aire de 1700 W a 2000 W de Calentamiento Ultrarrápido", "freidora de aire 1700w 2000w"],
  ["freidoras-de-aire-110v-latinoamerica-usa", "Mejores Freidoras de Aire 110–120 V para EE. UU., México, Colombia y Perú", "mejores freidoras de aire 110v usa mexico"],
  ["freidoras-de-aire-220v-espana-argentina-chile", "Mejores Freidoras de Aire 220–240 V para España, Chile y Argentina", "mejores freidoras de aire 220v espana"],
  ["freidoras-de-aire-para-oficina-recalentar", "Mejores Mini Freidoras de Aire para Oficina y Recalentado Crujiente", "mini freidora de aire oficina"],
  ["freidoras-de-aire-con-recetario-espanol-incluido", "Mejores Freidoras de Aire con Recetario Completo en Español", "freidora de aire con recetario espanol"],
  ["freidoras-de-aire-con-garantia-y-repuestos-faciles", "Mejores Freidoras de Aire con Repuestos de Cesta Fáciles de Conseguir", "freidora de aire con repuestos de cesta"],
];
for (const [slug, title, kw] of SPECIAL_SPECS_T) {
  addItem("freidoras-de-aire", "transactional", title, kw, slug);
}

// Brand-focused buying guides in freidoras-de-aire (top 18 real brands × 4 distinct commercial angles)
const TOP_BRANDS = [
  ["cosori", "Cosori", "Dual Blaze 6.4 L, TurboBlaze 6 L y Lite 3.8 L"],
  ["ninja", "Ninja", "Foodi Dual Zone AF300/AF400, MAX Pro 6.2 L y DoubleStack"],
  ["cecotec", "Cecotec Cecofry", "Bombastik 6000, Dual 9000, Full Inox 5500 y Advance"],
  ["philips", "Philips Airfryer", "Serie 3000, Serie 5000 Connected y Serie 7000 XXL"],
  ["xiaomi", "Xiaomi Smart Air Fryer", "Pro 4 L, 6.5 L y Essential 6 L"],
  ["moulinex", "Moulinex Easy Fry", "Max 5 L, Dual 8.3 L, Mega 7.5 L y Grill & Steam"],
  ["tefal", "Tefal", "Easy Fry & Grill, ActiFry Genius XL y Dual Easy Fry"],
  ["instant-vortex", "Instant Vortex", "Plus 6-en-1 ClearCook 5.7 L y VersaZone 8.5 L"],
  ["oster", "Oster", "Digital 4 L, Horno Freidora 22 L y DiamondForce"],
  ["gourmia", "Gourmia", "GAF686 6 Qt, GAF798 7 Qt y Digital 8 Qt"],
  ["princess", "Princess", "Aerofryer XL 4.5 L, XXL 5.5 L y Horno 11 L"],
  ["russell-hobbs", "Russell Hobbs", "Satisfry 4 L, 8 L y Medium con Grill"],
  ["aigostar", "Aigostar", "Cube 7 L, Hayden Pro y Maha 4 L"],
  ["create", "Create", "Fryer Air Pro 5.5 L y diseño minimalista"],
  ["fritaire", "Fritaire", "Freidora de cristal autolimpiable libre de teflón"],
  ["cuisinart", "Cuisinart", "AirFryer Toaster Oven TOA-60 y TOA-70 acero inox"],
  ["breville", "Breville", "Smart Oven Air Fryer Pro con convección súper rápida"],
  ["taurus", "Taurus", "Air Fry Digital 5.5 L, 6.5 L y Respire"],
];
for (const [bs, bname, models] of TOP_BRANDS) {
  addItem("freidoras-de-aire", "transactional", `Mejores Freidoras de Aire ${bname}: Catálogo y Modelos Recomendados`, `mejores freidoras de aire ${bname.toLowerCase()}`, `mejores-freidoras-de-aire-${bs}`, { meta: { brand: bname, models } });
  addItem("freidoras-de-aire", "transactional", `Freidoras de Aire ${bname} Familiares (6 L a 10 L): Análisis y Precios`, `freidora de aire ${bname.toLowerCase()} grande familiar`, `freidora-de-aire-${bs}-familiar`, { meta: { brand: bname, models } });
  addItem("freidoras-de-aire", "transactional", `Freidoras de Aire ${bname} Compactas (2 L a 4.5 L): ¿Cuál Elegir?`, `freidora de aire ${bname.toLowerCase()} pequena compacta`, `freidora-de-aire-${bs}-compacta`, { meta: { brand: bname, models } });
  addItem("freidoras-de-aire", "transactional", `Opiniones y Análisis de Freidoras de Aire ${bname}: Fiabilidad y Servicio`, `opiniones freidora de aire ${bname.toLowerCase()}`, `opiniones-freidoras-de-aire-${bs}`, { meta: { brand: bname, models } });
}

// Fill remaining freidoras-de-aire transactional slots with specific material/country/format buying guides
const EXTRA_FA_T = [
  ["freidoras-de-aire-sin-teflon-para-bebes-y-ninos", "Mejores Freidoras de Aire Sin Teflón para Cocinar a Bebés y Niños", "freidora de aire sin teflon para bebes"],
  ["freidoras-de-aire-con-cesta-de-vidrio-borosilicato-grande", "Mejores Freidoras de Aire con Bol de Vidrio Borosilicato de 4 a 6 Litros", "freidora de aire vidrio borosilicato grande"],
  ["freidoras-de-aire-exterior-acero-inoxidable-antihuellas", "Mejores Freidoras de Aire con Carcasa de Acero Inoxidable Antihuellas", "freidora de aire acero inoxidable antihuellas"],
  ["freidoras-de-aire-con-apagado-automatico-seguridad", "Mejores Freidoras de Aire con Apagado Automático y Protección Térmica", "freidora de aire apagado automatico seguridad"],
  ["freidoras-de-aire-para-hacer-pizza-30-cm", "Mejores Freidoras de Aire donde Cabe una Pizza de 25 a 30 cm", "freidora de aire para pizza grande"],
  ["freidoras-de-aire-con-recordatorio-de-volteo-shake", "Mejores Freidoras de Aire con Aviso Acústico de Volteo (Shake Reminder)", "freidora de aire aviso volteo shake"],
  ["freidoras-de-aire-funcion-mantener-caliente", "Mejores Freidoras de Aire con Modo Mantener Caliente Sin Resecar", "freidora de aire mantener caliente"],
  ["freidoras-de-aire-para-descongelar-y-hornear-pan", "Mejores Freidoras de Aire para Descongelar y Hornear Pan Crujiente", "freidora de aire hornear pan"],
  ["freidoras-de-aire-cesta-desmontable-sin-tornillos", "Mejores Freidoras de Aire con Rejilla Extraíble Sin Tornillos Oxidables", "freidora de aire rejilla sin tornillos"],
  ["freidoras-de-aire-con-filtro-de-olores-carbon", "Mejores Freidoras de Aire con Filtro Antiolores de Carbón Activo", "freidora de aire filtro antiolores"],
  ["freidoras-de-aire-profesionales-bar-cafeteria-pequena", "Mejores Freidoras de Aire Potentes para Pequeñas Cafeterías y Food Trucks", "freidora de aire profesional cafeteria"],
  ["freidoras-de-aire-con-doble-ventilador-turbo", "Mejores Freidoras de Aire con Ventilador Turbo de Alta Velocidad", "freidora de aire ventilador turbo"],
  ["freidoras-de-aire-estrechas-para-encimeras-pequenas", "Mejores Freidoras de Aire Estrechas (Menos de 26 cm de Ancho)", "freidora de aire estrecha encimera pequena"],
  ["freidoras-de-aire-bajas-para-armarios-colgantes", "Mejores Freidoras de Aire de Baja Altura para Muebles de Cocina", "freidora de aire baja altura muebles"],
  ["freidoras-de-aire-con-temporizador-hasta-24-horas", "Mejores Freidoras de Aire con Temporizador Largo (Hasta 24 Horas)", "freidora de aire temporizador 24 horas"],
  ["freidoras-de-aire-calidad-precio-amazon-espana", "Mejores Freidoras de Aire Más Vendidas en Amazon España: Análisis Real", "mejores freidoras de aire amazon espana"],
  ["freidoras-de-aire-calidad-precio-amazon-estados-unidos", "Mejores Freidoras de Aire Más Vendidas en Amazon USA en Español", "mejores freidoras de aire amazon usa"],
  ["freidoras-de-aire-para-regalar-navidad-bodas", "Mejores Freidoras de Aire para Regalar: Guía por Tipo de Hogar", "mejores freidoras de aire para regalar"],
  ["freidoras-de-aire-motor-sin-escobillas-larga-duracion", "Mejores Freidoras de Aire con Motor DC Sin Escobillas de Larga Duración", "freidora de aire motor sin escobillas"],
  ["freidoras-de-aire-temperatura-desde-30-grados", "Mejores Freidoras de Aire con Control Desde 30–40 °C para Fermentación", "freidora de aire desde 30 grados"],
];
for (const [slug, title, kw] of EXTRA_FA_T) {
  addItem("freidoras-de-aire", "transactional", title, kw, slug);
}

// Informational in freidoras-de-aire (45)
const FA_INFO = [
  ["como-elegir-capacidad-litros-freidora-de-aire", "Cómo Calcular los Litros Reales que Necesitas en tu Freidora de Aire", "como elegir litros freidora de aire"],
  ["potencia-watts-freidora-de-aire-importancia", "Cuántos Vatios (W) Debe Tener una Buena Freidora de Aire Según Litros", "cuantos vatios debe tener una freidora de aire"],
  ["cesta-cuadrada-vs-cesta-redonda-freidora-aire", "Cesta Cuadrada vs Cesta Redonda en Freidora de Aire: Superficie Útil Real", "cesta cuadrada vs redonda freidora de aire"],
  ["recubrimiento-ceramico-vs-teflon-ptfe-air-fryer", "Recubrimiento Cerámico vs PTFE (Teflón) en Freidoras de Aire: Seguridad y Duración", "ceramica vs teflon freidora de aire"],
  ["que-son-los-pfas-pfoa-en-freidoras-de-aire", "Qué Son los PFAS y PFOA en Freidoras de Aire y Cómo Identificar Modelos Libres", "pfas pfoa en freidoras de aire"],
  ["freidora-de-aire-cristal-ventajas-inconvenientes", "Freidora de Aire de Cristal Borosilicato: Ventajas Reales e Inconvenientes", "freidora de aire cristal ventajas desventajas"],
  ["freidora-de-aire-acero-inoxidable-se-pega-comida", "¿Se Pega la Comida en las Freidoras de Aire de Acero Inoxidable?", "freidora acero inoxidable se pega la comida"],
  ["diferencia-motor-dc-vs-ac-freidora-de-aire", "Motor DC vs Motor AC en Freidoras de Aire: Ruido, Velocidad y Consumo", "motor dc vs ac freidora de aire"],
  ["nivel-ruido-decibelios-freidoras-de-aire", "Cuántos Decibelios Hace una Freidora de Aire y Cómo Reducir Vibraciones", "cuanto ruido hace una freidora de aire"],
  ["freidora-de-aire-con-ventana-pierde-calor", "¿Pierden Calor o Eficiencia las Freidoras de Aire con Ventana Transparente?", "freidora de aire con ventana pierde calor"],
  ["diferencia-freidora-aire-analogica-vs-digital", "Freidora de Aire Analógica vs Digital: Precisión Térmica y Durabilidad", "freidora de aire analogica vs digital"],
  ["sirve-wifi-y-app-en-una-freidora-de-aire", "¿Merece la Pena Comprar una Freidora de Aire con WiFi y App Móvil?", "merece la pena freidora de aire wifi"],
  ["que-es-tecnologia-rapid-air-conveccion-360", "Cómo Funciona la Tecnología Rapid Air y la Convección 360° en Air Fryers", "como funciona tecnologia rapid air"],
  ["freidora-de-aire-con-vapor-como-funciona", "Cómo Funciona una Freidora de Aire con Vapor y Cuándo Marca la Diferencia", "como funciona freidora de aire con vapor"],
  ["freidora-de-aire-vs-horno-conveccion-diferencias", "Freidora de Aire vs Horno de Convección Tradicional: Diferencias Técnicas", "freidora de aire vs horno conveccion"],
  ["freidora-de-aire-vs-freidora-de-aceite-tradicional", "Freidora de Aire vs Freidora de Aceite: Textura, Coste de Aceite y Calorías", "freidora de aire vs freidora de aceite"],
  ["freidora-de-aire-vs-microondas-grill", "Freidora de Aire vs Microondas con Grill: ¿Cuál Calienta y Dora Mejor?", "freidora de aire vs microondas con grill"],
  ["freidora-de-aire-vs-olla-programable-instant-pot", "Freidora de Aire vs Olla Eléctrica Multifunción: ¿Cuál Comprar Primero?", "freidora de aire vs olla electrica"],
  ["litros-utiles-vs-litros-comerciales-air-fryer", "Litros Comerciales vs Capacidad Útil Real en Freidoras de Aire (Cómo Medirla)", "litros utiles reales freidora de aire"],
  ["cuanto-espacio-encimera-necesita-freidora-aire", "Medidas y Espacio de Ventilación Necesario en Encimera para tu Air Fryer", "espacio ventilacion freidora de aire"],
  ["rango-temperatura-ideal-freidora-de-aire", "Por Qué Importa el Rango de Temperatura (40 °C a 230 °C) al Elegir Air Fryer", "rango temperatura ideal freidora de aire"],
  ["freidora-de-aire-pala-removedora-pros-contras", "Freidoras con Pala Removedora Automática: Cuándo Ayudan y Cuándo Rompen la Comida", "pala removedora freidora de aire pros contras"],
  ["es-seguro-plastico-exterior-freidora-de-aire", "Plásticos Libres de BPA en Freidoras de Aire: Qué Partes Tocan el Alimento", "plastico libre bpa freidora de aire"],
  ["que-significa-modo-max-crisp-y-broil-air-fryer", "Qué Significan los Modos Air Fry, Roast, Bake, Broil y Max Crisp en tu Freidora", "que significan modos air fryer max crisp"],
  ["cuantos-gramos-papas-caben-segun-litros", "Cuántos Gramos de Papas o Pollo Caben Según los Litros de la Cesta (Tabla)", "cuantos gramos caben en freidora de aire"],
  ["diferencia-freidora-cesta-unica-vs-horno-air-fryer", "Freidora de Cesta Extraíble vs Horno Freidora de Puerta: Guía de Decisión", "freidora cesta vs horno freidora de aire"],
  ["consumo-electrico-freidora-pequena-vs-grande", "¿Gasta Más Luz una Freidora de 8 Litros que una de 4 Litros? Cálculo Real", "consumo luz freidora pequena vs grande"],
  ["se-puede-enchufar-freidora-de-aire-en-regleta", "¿Se Puede Enchufar una Freidora de Aire en una Regleta o Alargador?", "enchufar freidora de aire en regleta"],
  ["voltaje-110v-vs-220v-freidoras-de-aire-viaje", "Voltaje 110 V vs 220 V en Freidoras de Aire: Por Qué No Usar Adaptadores Simples", "voltaje 110v vs 220v freidora de aire"],
  ["como-leer-ficha-tecnica-freidora-de-aire", "Cómo Leer la Ficha Técnica de una Freidora de Aire Sin Caer en Marketing", "como leer ficha tecnica freidora de aire"],
  ["freidora-de-aire-con-resistencia-halogena-vs-metalica", "Resistencia Halógena vs Resistencia Tubular de Acero en Freidoras de Aire", "resistencia halogena vs metalica freidora"],
  ["garantia-y-repuestos-freidoras-de-aire-europa-usa", "Garantía, Repuestos de Cesta y Servicio Técnico: Qué Revisar Antes de Comprar", "repuestos cesta garantia freidora de aire"],
  ["olor-a-plastico-nuevo-freidora-de-aire-es-normal", "Por Qué Huele a Plástico una Freidora Nueva y Protocolo Seguro de Curado", "olor a plastico nuevo freidora de aire"],
  ["materiales-cesta-aluminio-vs-acero-inoxidable", "Cesta de Aluminio Recubierto vs Acero Inoxidable: Conductividad y Peso", "cesta aluminio vs acero inoxidable air fryer"],
  ["freidora-de-aire-emite-radiacion-mitos-ciencia", "¿Emite Radiación la Freidora de Aire? Explicación Física Frente al Microondas", "freidora de aire emite radiacion mito"],
  ["cuanto-peso-soporta-rejilla-freidora-de-aire", "Peso Máximo Recomendado en la Cesta para No Forzar el Flujo de Aire", "peso maximo cesta freidora de aire"],
  ["temperatura-externa-carcasa-freidora-seguridad-ninos", "Aislamiento Térmico Exterior en Freidoras de Aire: Seguridad con Niños", "carcasa fria seguridad ninos air fryer"],
  ["freidora-de-aire-con-doble-resistencia-ahorra-tiempo", "¿Ahorra Realmente Tiempo y Electricidad la Doble Resistencia en Air Fryer?", "doble resistencia air fryer merece la pena"],
  ["diferencia-entre-freidora-de-aire-y-olla-halogena", "Freidora de Aire Moderna vs Horno Halógeno de Cristal Antiguo", "freidora de aire vs horno halogeno"],
  ["cuando-cambiar-de-freidora-de-aire-senales", "7 Señales Claras de que Debes Sustituir tu Freidora de Aire Antigua", "cuando cambiar freidora de aire"],
  ["reacondicionadas-freidoras-de-aire-conviene", "¿Conviene Comprar una Freidora de Aire Reacondicionada? Qué Revisar", "comprar freidora de aire reacondicionada"],
  ["freidora-de-aire-con-sonda-como-funciona", "Cómo Funciona la Sonda de Temperatura Integrada en Freidoras Avanzadas", "como funciona sonda temperatura air fryer"],
  ["calibracion-termostato-freidoras-de-aire", "Por Qué Dos Freidoras a 200 °C Cocinan a Distinta Velocidad (Desviación Térmica)", "desviacion termica freidora de aire"],
  ["flujo-aire-superior-vs-inferior-resultados", "Aerodinámica del Flujo de Aire en la Cesta: Por Qué Importan las Ranuras", "flujo aire cesta ranuras freidora"],
  ["historia-evolucion-freidoras-de-aire-modernas", "Evolución Tecnológica de las Freidoras de Aire: De Cestas Pequeñas a Dual Zone", "evolucion freidoras de aire"],
];
for (const [slug, title, kw] of FA_INFO) {
  addItem("freidoras-de-aire", "informational", title, kw, slug);
}

// =========================================================================
// 2. HORNOS Y DOBLE CESTA (T: 135, I: 45)
// =========================================================================
const DUAL_SPECS_T = [
  ["freidoras-doble-cesta-8-litros", "Mejores Freidoras de Aire de Doble Cesta de 8 Litros (2 × 4 L)", "freidora doble cesta 8 litros"],
  ["freidoras-doble-cesta-9-litros", "Mejores Freidoras de Aire de Doble Cesta de 9 a 9.5 Litros", "freidora doble cesta 9 litros"],
  ["freidoras-doble-cesta-10-litros", "Mejores Freidoras de Aire de Doble Cesta de 10 a 11 Litros XXL", "freidora doble cesta 10 litros"],
  ["freidoras-doble-cesta-compactas-6-7-litros", "Mejores Freidoras de Aire de Doble Cesta Compactas (6 a 7.6 Litros)", "freidora doble cesta compacta 6 7 litros"],
  ["freidoras-doble-cesta-con-divisor-extraible-megazone", "Mejores Freidoras con Divisor Extraíble (FlexDrawer / MegaZone) para Asados Grandes", "freidora aire divisor extraible megazone"],
  ["freidoras-doble-cesta-baratas-menos-120-euros", "Mejores Freidoras de Doble Cesta Económicas por Menos de 120 €", "freidora doble cesta barata menos 120"],
  ["freidoras-doble-cesta-con-ventanas-iluminadas", "Mejores Freidoras de Doble Cesta con Ventana y Luz en Ambos Cajones", "freidora doble cesta con ventana"],
  ["freidoras-doble-cesta-asimetricas-cajon-grande-pequeno", "Mejores Freidoras de Doble Cesta Asimétrica (Cajón Grande + Guarnición)", "freidora doble cesta asimetrica"],
  ["freidoras-doble-cesta-acero-inoxidable", "Mejores Freidoras de Aire de Doble Cesta con Acabado en Acero Inoxidable", "freidora doble cesta acero inoxidable"],
  ["freidoras-doble-cesta-sin-pfas-ceramica", "Mejores Freidoras de Doble Cesta con Recubrimiento Cerámico Sin PFAS", "freidora doble cesta ceramica sin pfas"],
  ["freidoras-doble-cesta-con-funcion-vapor-y-grill", "Mejores Freidoras de Doble Cesta con Función Vapor y Plancha Grill", "freidora doble cesta con vapor grill"],
  ["freidoras-doble-cesta-para-familias-numerosas", "Mejores Freidoras de Doble Cesta para Familias de 5 a 8 Personas", "freidora doble cesta familias numerosas"],
  ["freidoras-doble-cesta-para-celiacos-sin-gluten", "Mejores Freidoras de Doble Cesta para Separar Comida Sin Gluten", "freidora doble cesta celiacos sin gluten"],
  ["freidoras-doble-cesta-con-sonda-de-carne", "Mejores Freidoras de Doble Cesta con Sonda Digital de Temperatura", "freidora doble cesta con sonda"],
  ["freidoras-doble-cesta-silenciosas", "Mejores Freidoras de Doble Cesta Más Silenciosas para Cocinas Abiertas", "freidora doble cesta silenciosa"],
  ["hornos-freidora-de-aire-12-litros", "Mejores Hornos Freidora de Aire de 12 Litros con Bandejas Múltiples", "horno freidora de aire 12 litros"],
  ["hornos-freidora-de-aire-15-litros", "Mejores Hornos Freidora de Aire de 15 Litros con Puerta Abatible", "horno freidora de aire 15 litros"],
  ["hornos-freidora-de-aire-18-20-litros", "Mejores Hornos Freidora de Aire de 18 a 20 Litros Familiares", "horno freidora de aire 18 20 litros"],
  ["hornos-freidora-de-aire-22-25-litros", "Mejores Hornos Freidora de Aire de 22 a 25 Litros que Sustituyen al Horno", "horno freidora de aire 22 25 litros"],
  ["hornos-freidora-de-aire-30-litros-xxl", "Mejores Hornos Freidora de Aire XXL de 28 a 32 Litros", "horno freidora de aire 30 litros"],
  ["hornos-freidora-con-rostizador-pollo-giratorio", "Mejores Hornos Freidora de Aire con Espetón Rostizador Giratorio", "horno freidora de aire con rostizador"],
  ["hornos-freidora-puerta-francesa-doble", "Mejores Hornos Freidora de Aire con Puerta Francesa de Doble Hoja", "horno freidora puerta francesa"],
  ["hornos-freidora-interior-acero-inoxidable-sin-teflon", "Mejores Hornos Freidora de Aire 100 % Acero Inoxidable Sin Teflón", "horno freidora acero inoxidable sin teflon"],
  ["hornos-freidora-con-cesta-giratoria-tambor", "Mejores Hornos Freidora de Aire con Tambor Giratorio para Papas", "horno freidora tambor giratorio"],
  ["hornos-freidora-con-funcion-deshidratador-bandejas", "Mejores Hornos Freidora de Aire con 3 a 5 Bandejas Deshidratadoras", "horno freidora bandejas deshidratador"],
  ["hornos-freidora-para-pizzas-30-cm-piedra", "Mejores Hornos Freidora de Aire para Pizza Artesanal de 30 cm", "horno freidora para pizza 30 cm"],
  ["hornos-freidora-sobremesa-bajo-consumo", "Mejores Hornos Freidora de Sobremesa de Bajo Consumo Eléctrico", "horno freidora bajo consumo"],
  ["hornos-freidora-con-conveccion-dual-arriba-abajo", "Mejores Hornos Freidora con Resistencias Independientes Arriba y Abajo", "horno freidora doble resistencia"],
  ["ollas-multicooker-con-tapa-freidora-de-aire", "Mejores Ollas Multicooker a Presión con Tapa Freidora de Aire (Ninja Foodi / Instant)", "olla multicooker con tapa freidora de aire"],
  ["microondas-con-funcion-freidora-de-aire", "Mejores Microondas Combinados con Función Freidora de Aire", "microondas con funcion freidora de aire"],
];
for (const [slug, title, kw] of DUAL_SPECS_T) {
  addItem("hornos-y-doble-cesta", "transactional", title, kw, slug);
}

// Specific Dual Zone & Air Fryer Oven models & brand guides in hornos-y-doble-cesta
const DUAL_BRANDS_MODELS = [
  ["ninja-foodi-dual-zone-af300eu-7-6l", "Ninja Foodi Dual Zone AF300EU (7.6 L): Análisis, Medidas y Rendimiento", "ninja foodi dual zone af300eu"],
  ["ninja-foodi-max-dual-zone-af400eu-9-5l", "Ninja Foodi MAX Dual Zone AF400EU (9.5 L): Opinión y Prueba Técnica", "ninja foodi max dual zone af400eu"],
  ["ninja-foodi-flexdrawer-af500eu-10-4l", "Ninja Foodi FlexDrawer AF500EU (10.4 L): Análisis del Divisor MegaZone", "ninja foodi flexdrawer af500eu"],
  ["ninja-doublestack-xl-sl400eu-9-5l", "Ninja DoubleStack XL SL400EU (9.5 L): Análisis de la Doble Cesta Vertical", "ninja doublestack xl sl400eu"],
  ["ninja-foodi-max-af451eu-con-sonda", "Ninja Foodi MAX AF451EU con Sonda Digital: Prueba de Precisión", "ninja foodi max af451eu sonda"],
  ["cosori-dual-zone-8-5l-chef-edition", "Cosori Dual Zone 8.5 L Chef Edition: Análisis de Doble Cesta con Ventanas", "cosori dual zone 8.5l"],
  ["cosori-dual-blaze-twin-fry-10l", "Cosori Dual Blaze TwinFry 10 L (4 Resistencias): Análisis Completo", "cosori dual blaze twinfry 10l"],
  ["cecotec-cecofry-dual-9000", "Cecotec Cecofry Dual 9000 (9 L): Opinión, Consumo y Comparativa", "cecotec cecofry dual 9000"],
  ["cecotec-cecofry-advance-9000-window", "Cecotec Cecofry Advance 9000 Window: Análisis de Doble Cesta con Visor", "cecotec cecofry advance 9000 window"],
  ["cecotec-cecofry-duoheat-10000", "Cecotec Cecofry DuoHeat 10000 (Doble Resistencia): Análisis Técnico", "cecotec cecofry duoheat 10000"],
  ["cecotec-bake-fry-2500-touch-steel", "Cecotec Bake&Fry 2500 Touch Steel (25 L): Análisis del Horno Freidora", "cecotec bake fry 2500 touch steel"],
  ["philips-airfryer-serie-3000-doble-cesta-9l", "Philips Airfryer Serie 3000 Doble Cesta (9 L Asimétrica): Análisis", "philips airfryer serie 3000 doble cesta"],
  ["moulinex-easy-fry-dual-8-3l", "Moulinex Easy Fry Dual (8.3 L): Prueba de Cajones Asimétricos 5.2 + 3.1 L", "moulinex easy fry dual 8.3l"],
  ["tefal-dual-easy-fry-grill-8-3l", "Tefal Dual Easy Fry & Grill (8.3 L): Análisis de Doble Zona y Plancha", "tefal dual easy fry grill 8.3l"],
  ["instant-vortex-plus-versazone-8-5l", "Instant Vortex Plus VersaZone (8.5 L): Divisor Extraíble y ClearCook", "instant vortex plus versazone 8.5l"],
  ["instant-vortex-plus-dual-drawer-7-6l", "Instant Vortex Plus Dual Drawer (7.6 L): Análisis de Doble Cesta", "instant vortex plus dual drawer 7.6l"],
  ["ninja-foodi-10-en-1-horno-dt200eu", "Ninja Foodi 10 en 1 XL DT200EU: Análisis del Horno Freidora de Sobremesa", "ninja foodi 10 en 1 dt200eu"],
  ["ninja-foodi-8-en-1-sp101eu-abatible", "Ninja Foodi 8 en 1 SP101EU Abatible: Horno Freidora que Se Guarda Vertical", "ninja foodi sp101eu abatible"],
  ["cosori-horno-freidora-12l-chef-edition", "Cosori Horno Freidora de Aire 12 L: Análisis con Bandejas y Rostizador", "cosori horno freidora 12l"],
  ["cosori-horno-freidora-25l-acero-inox", "Cosori Horno Freidora 25 L (CS130-AO): Análisis para Familias Grandes", "cosori horno freidora 25l"],
  ["oster-horno-freidora-22l-puerta-francesa", "Oster Horno Freidora 22 L Puerta Francesa: Análisis y Rendimiento", "oster horno freidora 22l"],
  ["cuisinart-toa-60-toa-70-horno-freidora", "Cuisinart TOA-60 y TOA-70: Análisis del Horno Freidora en Acero Inoxidable", "cuisinart toa 60 toa 70 horno freidora"],
  ["breville-smart-oven-air-fryer-pro", "Breville Smart Oven Air Fryer Pro: Análisis de Alta Gama para Repostería", "breville smart oven air fryer pro"],
  ["princess-182075-horno-freidora-11l", "Princess Aerofryer Oven 11 L: Análisis con Tambor Giratorio y Rejillas", "princess aerofryer oven 11l"],
  ["innsky-horno-freidora-10l-acero-inox", "Innsky Horno Freidora 10 L: Análisis de Accesorios y Limpieza", "innsky horno freidora 10l"],
  ["aigostar-horno-freidora-12l", "Aigostar Horno Freidora 12 L: Opinión y Relación Calidad-Precio", "aigostar horno freidora 12l"],
  ["cecotec-cecofry-experience-12000", "Cecotec Cecofry Experience 12000 (12 L): Análisis del Horno Compacto", "cecotec cecofry experience 12000"],
  ["russell-hobbs-satisfry-air-grill-multicooker", "Russell Hobbs Satisfry Air & Grill Multicooker: 7 Funciones en 1", "russell hobbs satisfry multicooker"],
  ["ninja-foodi-max-op500eu-olla-freidora", "Ninja Foodi MAX 9 en 1 OP500EU: Olla a Presión + Freidora de Aire", "ninja foodi max op500eu"],
  ["instant-pot-duo-crisp-ultimate-lid", "Instant Pot Duo Crisp Ultimate Lid: Análisis de Olla + Air Fryer Integrada", "instant pot duo crisp ultimate lid"],
];
for (const [slug, title, kw] of DUAL_BRANDS_MODELS) {
  addItem("hornos-y-doble-cesta", "transactional", title, kw, slug);
}

// Programmatic distinct buying guides in hornos-y-doble-cesta (by use case, brand dual-zone, and oven capacity)
const HORNOS_CASES = [
  ["pollo-asado-y-guarnicion-simultanea", "para Pollo Asado y Guarnición a la Vez"],
  ["pescado-y-verduras-sin-mezclar-olores", "para Pescado y Verduras Sin Mezclar Olores"],
  ["panaderia-y-reposteria-en-3-niveles", "para Panadería y Repostería en Varios Niveles"],
  ["deshidratar-frutas-y-jerky-en-bandejas", "para Deshidratar Frutas y Carne Seca (Jerky)"],
  ["pizzas-congeladas-y-masa-fresca", "para Pizzas Congeladas y Masa Fresca Crujiente"],
  ["asados-navidenos-y-bandejas-grandes", "para Asados Navideños y Reuniones Familiares"],
  ["almuerzos-saludables-batch-cooking", "para Meal Prep y Batch Cooking de la Semana"],
  ["cocinas-pequenas-sin-horno-empotrado", "para Apartamentos Sin Horno Empotrado"],
  ["familias-con-hijos-menus-distintos", "para Familias con Menús Distintos (Niños y Adultos)"],
  ["vegetarianos-y-carnivoros-misma-casa", "para Cocinar Menú Vegano y Carne Sin Contaminación"],
  ["desayunos-tostadas-y-huevos-a-la-vez", "para Desayunos Completos en Menos de 8 Minutos"],
  ["gratinar-lasanas-y-canelones-en-fuentes", "para Gratinar Lasañas y Fuentes de Vidrio Pyrex"],
  ["ahorrar-luz-frente-al-horno-tradicional", "para Ahorrar Electricidad Frente al Horno Convencional"],
  ["hacer-patatas-en-tambor-giratorio", "con Tambor Giratorio para Patatas Sin Agitar"],
  ["cocinar-dos-temperaturas-sync-finish", "con Tecnología Sync Finish a Dos Temperaturas"],
];
for (const [cs, clabel] of HORNOS_CASES) {
  addItem("hornos-y-doble-cesta", "transactional", `Mejores Freidoras de Doble Cesta ${clabel}`, `freidora doble cesta ${cs.replace(/-/g, " ")}`, `doble-cesta-${cs}`);
  addItem("hornos-y-doble-cesta", "transactional", `Mejores Hornos Freidora de Aire ${clabel}`, `horno freidora de aire ${cs.replace(/-/g, " ")}`, `horno-freidora-${cs}`);
}

const DUAL_VS_PAIRS = [
  ["ninja-af400eu-vs-cosori-dual-zone-8-5l", "Ninja AF400EU (9.5 L) vs Cosori Dual Zone (8.5 L): ¿Cuál Doble Cesta Gana?", "ninja af400eu vs cosori dual zone"],
  ["ninja-af300eu-vs-ninja-af400eu", "Ninja AF300EU (7.6 L) vs Ninja AF400EU (9.5 L): Diferencias de Tamaño y Potencia", "ninja af300eu vs af400eu"],
  ["ninja-af400eu-vs-ninja-flexdrawer-af500eu", "Ninja AF400EU vs Ninja FlexDrawer AF500EU: Dos Cajones vs MegaZone", "ninja af400eu vs flexdrawer af500eu"],
  ["ninja-doublestack-vs-ninja-af400eu", "Ninja DoubleStack Vertical vs Ninja AF400EU Horizontal: Comparativa Real", "ninja doublestack vs af400eu"],
  ["cecotec-dual-9000-vs-ninja-af400eu", "Cecotec Cecofry Dual 9000 vs Ninja AF400EU: ¿Merece la Diferencia de Precio?", "cecotec dual 9000 vs ninja af400eu"],
  ["moulinex-easy-fry-dual-vs-philips-3000-dual", "Moulinex Easy Fry Dual 8.3 L vs Philips Serie 3000 Doble Cesta 9 L", "moulinex dual vs philips doble cesta"],
  ["cosori-twinfry-10l-vs-ninja-flexdrawer", "Cosori TwinFry 10 L (4 Resistencias) vs Ninja FlexDrawer 10.4 L", "cosori twinfry 10l vs ninja flexdrawer"],
  ["instant-versazone-vs-ninja-flexdrawer", "Instant Vortex VersaZone 8.5 L vs Ninja FlexDrawer 10.4 L: Divisor Extraíble", "instant versazone vs ninja flexdrawer"],
  ["ninja-dt200eu-vs-cosori-horno-25l", "Ninja Foodi DT200EU vs Cosori Horno Freidora 25 L: Comparativa de Hornos", "ninja dt200eu vs cosori horno 25l"],
  ["cecotec-bake-fry-2500-vs-oster-horno-22l", "Cecotec Bake&Fry 2500 vs Oster Horno Freidora 22 L: Duelo Familiar", "cecotec bake fry 2500 vs oster 22l"],
  ["cuisinart-toa-70-vs-breville-smart-oven-air", "Cuisinart TOA-70 vs Breville Smart Oven Air Fryer Pro: Acero Inox Premium", "cuisinart toa 70 vs breville smart oven"],
  ["horno-freidora-12l-vs-doble-cesta-9l", "Horno Freidora 12 L vs Freidora Doble Cesta 9 L: ¿Cuál Elegir en Casa?", "horno freidora 12l vs doble cesta 9l"],
  ["doble-cesta-8l-vs-cesta-unica-6l", "Doble Cesta de 8 L vs Cesta Única de 6 L: Rendimiento y Espacio Real", "doble cesta 8l vs cesta unica 6l"],
  ["cosori-dual-blaze-6-4l-vs-ninja-max-pro-6-2l", "Cosori Dual Blaze 6.4 L vs Ninja MAX Pro 6.2 L: Doble Resistencia vs 240 °C", "cosori dual blaze vs ninja max pro"],
  ["ninja-foodi-op500eu-vs-instant-pot-duo-crisp", "Ninja Foodi MAX Olla-Freidora vs Instant Pot Duo Crisp: ¿Cuál Es Mejor?", "ninja foodi vs instant pot duo crisp"],
  ["cecotec-duoheat-10000-vs-cosori-twinfry", "Cecotec Cecofry DuoHeat 10000 vs Cosori TwinFry 10 L: Doble Calor", "cecotec duoheat vs cosori twinfry"],
  ["tefal-dual-easy-fry-vs-ninja-af300eu", "Tefal Dual Easy Fry 8.3 L vs Ninja AF300EU 7.6 L: Comparativa Directa", "tefal dual easy fry vs ninja af300eu"],
  ["philips-doble-cesta-vs-ninja-af400eu", "Philips Serie 3000 Doble Cesta vs Ninja Foodi MAX AF400EU", "philips doble cesta vs ninja af400eu"],
  ["cosori-horno-12l-vs-princess-11l", "Cosori Horno Freidora 12 L vs Princess Aerofryer 11 L: Bandejas y Rostizador", "cosori horno 12l vs princess 11l"],
  ["horno-freidora-25l-vs-horno-electrico-sobremesa", "Horno Freidora de Aire 25 L vs Mini Horno Eléctrico Tradicional", "horno freidora 25l vs horno sobremesa"],
  ["mejores-freidoras-doble-cesta-2000w-2800w", "Mejores Freidoras de Doble Cesta de Alta Potencia (2200 W a 2850 W)", "freidora doble cesta alta potencia 2400w"],
  ["mejores-hornos-freidora-con-bandeja-recogemigas", "Mejores Hornos Freidora de Aire Fáciles de Limpiar con Bandeja Recogemigas", "horno freidora bandeja recogemigas"],
  ["mejores-freidoras-doble-cesta-amazon-espana", "Mejores Freidoras de Doble Cesta Más Vendidas en Amazon España", "mejores freidoras doble cesta amazon espana"],
  ["mejores-freidoras-doble-cesta-amazon-usa", "Mejores Freidoras de Doble Cesta (Dual Zone) Más Vendidas en Amazon USA", "mejores freidoras doble cesta amazon usa"],
  ["mejores-hornos-freidora-acero-sin-plastico", "Mejores Hornos Freidora Sin Plástico en la Cavidad (100 % Metal y Vidrio)", "horno freidora sin plastico interior"],
  ["mejores-freidoras-doble-resistencia-6-a-10-litros", "Mejores Freidoras de Doble Resistencia de 6 a 10 Litros", "freidora doble resistencia 6 10 litros"],
  ["mejores-freidoras-verticales-doble-cajon", "Mejores Freidoras Verticales de Doble Cajón para Cocinas Estrechas", "freidora vertical doble cajon"],
  ["mejores-hornos-freidora-con-luz-halogena-interior", "Mejores Hornos Freidora con Luz Interior y Puerta Fría Doble Cristal", "horno freidora doble cristal luz interior"],
  ["mejores-freidoras-doble-cesta-cajones-cuadrados", "Mejores Freidoras de Doble Cesta con Cajones Anchos Cuadrados", "freidora doble cesta cajones anchos"],
  ["mejores-hornos-freidora-para-empanadas-y-panes", "Mejores Hornos Freidora para Hornear Empanadas, Bollos y Pan de Molde", "horno freidora para empanadas y pan"],
  ["mejores-freidoras-doble-cesta-con-recetas-guiadas", "Mejores Freidoras de Doble Cesta con Programas Automáticos Precisos", "freidora doble cesta programas automaticos"],
  ["mejores-hornos-freidora-bajo-ruido", "Mejores Hornos Freidora de Aire Silenciosos para Uso Diario", "horno freidora silencioso"],
  ["mejores-hornos-freidora-multifuncion-10-en-1", "Mejores Hornos Freidora Multifunción 10 en 1 y 12 en 1", "horno freidora multifuncion 10 en 1"],
  ["mejores-freidoras-doble-cesta-uso-diario-parejas", "Mejores Freidoras de Doble Cesta para Parejas que Cocinan Plato + Guarnición", "freidora doble cesta parejas"],
  ["mejores-hornos-freidora-calidad-precio-menos-150", "Mejores Hornos Freidora de Aire Calidad-Precio por Menos de 150 €", "horno freidora menos 150 euros"],
  ["mejores-hornos-freidora-premium-acero-inoxidable", "Mejores Hornos Freidora Premium de Acero Inoxidable para Chefs Caseros", "horno freidora premium acero inoxidable"],
  ["mejores-freidoras-flexdrawer-sin-divisor-central", "Mejores Freidoras con Zona Flexible para Costillares y Pescados Enteros", "freidora aire zona flexible costillar"],
  ["mejores-hornos-freidora-funcion-tostadora-4-rebanadas", "Mejores Hornos Freidora de Aire con Función Tostadora de 4 a 6 Rebanadas", "horno freidora tostadora 6 rebanadas"],
  ["mejores-freidoras-doble-cesta-revestimiento-titanio", "Mejores Freidoras de Doble Cesta con Revestimiento Reforzado Antirrayas", "freidora doble cesta revestimiento reforzado"],
  ["mejores-hornos-freidora-temperatura-230-grados", "Mejores Hornos Freidora que Alcanzan 230 °C Reales para Gratinar", "horno freidora 230 grados"],
  ["mejores-freidoras-doble-cesta-con-rejas-doble-nivel", "Mejores Freidoras de Doble Cesta Compatibles con Rejillas de Doble Nivel", "freidora doble cesta rejillas doble nivel"],
];
for (const [slug, title, kw] of DUAL_VS_PAIRS) {
  addItem("hornos-y-doble-cesta", "transactional", title, kw, slug);
}

// Informational in hornos-y-doble-cesta (45)
const HORNOS_INFO = [
  ["como-funciona-sync-finish-doble-cesta", "Cómo Funciona Sync Finish y Match Cook en Freidoras de Doble Cesta", "como funciona sync finish doble cesta"],
  ["doble-cesta-vs-cesta-unica-cuando-conviene", "Doble Cesta vs Cesta Única: Cuándo Merece la Pena el Salto", "doble cesta vs cesta unica ventajas"],
  ["horno-freidora-vs-freidora-cesta-limpieza-dorado", "Horno Freidora de Aire vs Freidora de Cesta: Limpieza, Dorado y Velocidad", "horno freidora vs freidora de cesta"],
  ["cuanto-consume-freidora-doble-cesta-2400w", "Consumo Real de una Freidora de Doble Cesta (2470 W): ¿Sube la Factura?", "cuanto consume freidora doble cesta"],
  ["como-cocinar-en-dos-cestas-a-la-vez-tiempos", "Guía para Cocinar Proteína y Guarnición a la Vez en Doble Cesta Sin Errores", "cocinar en dos cestas a la vez tiempos"],
  ["ventajas-divisor-extraible-megazone-flexdrawer", "Cómo Aprovechar el Divisor Extraíble (MegaZone / FlexDrawer) en Comidas Grandes", "ventajas divisor extraible megazone"],
  ["doble-cesta-vertical-vs-horizontal-flujo-aire", "Doble Cesta Vertical Apilada vs Horizontal: Comparación de Flujo de Aire", "doble cesta vertical vs horizontal"],
  ["como-usar-rostizador-giratorio-horno-freidora", "Cómo Montar y Usar el Espetón Rostizador en un Horno Freidora de Aire", "como usar rostizador horno freidora"],
  ["como-usar-tambor-giratorio-papas-horno-air-fryer", "Cómo Usar el Tambor Giratorio para Papas y Frutos Secos en Horno Freidora", "como usar tambor giratorio horno freidora"],
  ["posicion-bandejas-horno-freidora-de-aire", "En Qué Nivel Colocar Cada Bandeja en un Horno Freidora para Cocción Pareja", "posicion bandejas horno freidora"],
  ["como-limpiar-cristal-puerta-horno-freidora", "Cómo Limpiar el Cristal y las Paredes Interiores de un Horno Freidora Sin Rayar", "como limpiar horno freidora de aire"],
  ["cuanto-pesa-y-mide-freidora-doble-cesta", "Medidas Reales de Freidoras de Doble Cesta: Cómo Comprobar si Cabe en tu Encimera", "medidas freidora doble cesta encimera"],
  ["es-posible-usar-una-sola-cesta-en-dual-zone", "¿Se Puede Usar Una Sola Cesta en una Freidora Dual Zone y Ahorrar Luz?", "usar una sola cesta en dual zone"],
  ["por-que-tarda-mas-cuando-usas-las-dos-cestas", "Por Qué Tarda 2–3 Minutos Más al Usar Ambas Cestas a la Vez (Reparto de Vatios)", "por que tarda mas usar dos cestas"],
  ["doble-resistencia-superior-inferior-como-funciona", "Cómo Funciona la Doble Resistencia Superior e Inferior y Qué Alimentos Mejora", "como funciona doble resistencia air fryer"],
  ["puede-un-horno-freidora-sustituir-horno-grande", "¿Puede un Horno Freidora de 20–25 L Sustituir al Horno Convencional de 60 cm?", "horno freidora sustituye horno convencional"],
  ["que-moldes-caben-en-cajon-doble-cesta", "Qué Medidas de Moldes Caben en Cajones de Doble Cesta (3.8 L a 5.2 L)", "medidas moldes doble cesta"],
  ["cestas-asimetricas-vs-simetricas-cual-es-mejor", "Cestas Asimétricas (5 L + 3 L) vs Simétricas (4.5 L + 4.5 L): Guía Práctica", "cestas asimetricas vs simetricas"],
  ["como-deshidratar-en-horno-freidora-temperaturas", "Tabla de Deshidratado en Horno Freidora: Frutas, Hierbas y Tomates Secos", "como deshidratar en horno freidora"],
  ["como-evitar-goteo-grasa-horno-freidora", "Cómo Colocar la Bandeja Recogegrasas en un Horno Freidora para Evitar Humo", "evitar humo grasa horno freidora"],
  ["diferencia-horno-freidora-y-horno-sobremesa-ventilador", "Diferencia Entre Horno Freidora de Aire y Mini Horno con Convección Estándar", "horno freidora vs mini horno conveccion"],
  ["ventajas-puerta-francesa-horno-freidora", "Puerta Francesa vs Puerta Abatible en Hornos Freidora: Ergonomía y Calor", "puerta francesa vs abatible horno freidora"],
  ["como-hornear-dos-pizzas-en-horno-freidora", "Cómo Hornear Dos Pizzas o Dos Bandejas a la Vez en Horno Freidora Rotando Niveles", "hornear dos bandejas horno freidora"],
  ["errores-comunes-freidora-doble-cesta", "8 Errores Comunes al Usar una Freidora de Doble Cesta por Primera Vez", "errores comunes freidora doble cesta"],
  ["como-sincronizar-pollo-y-papas-en-dual-zone", "Combinaciones Perfectas de Tiempos en Dual Zone: Pollo + Papas, Salmón + Brócoli", "combinaciones tiempos dual zone"],
  ["olla-multicooker-con-tapa-air-fryer-ventajas-limites", "Olla a Presión con Tapa Freidora de Aire: Ventajas Reales y Límites de Capacidad", "olla con tapa air fryer ventajas limites"],
  ["microondas-air-fryer-merece-la-pena", "¿Merece la Pena un Microondas con Función Air Fryer Frente a un Equipo Dedicado?", "microondas con air fryer merece la pena"],
  ["calor-exterior-horno-freidora-proteccion-muebles", "Cuánto Calor Desprende un Horno Freidora y Distancia de Seguridad Bajo Muebles", "calor exterior horno freidora muebles"],
  ["cuanto-tiempo-precalentar-horno-freidora-20l", "Tiempo Óptimo de Precalentado en Hornos Freidora de 12 L a 25 L", "precalentar horno freidora tiempo"],
  ["como-hacer-pollo-rostizado-entero-horno-freidora", "Guía de Pollo Entero al Rostizador en Horno Freidora: Peso Máximo, Atado y °C", "pollo rostizado horno freidora peso"],
  ["se-mezclan-olores-en-freidora-doble-cesta", "¿Se Mezclan los Olores Entre Cajones en una Freidora de Doble Cesta?", "se mezclan olores doble cesta"],
  ["capacidad-real-cajon-4-5-litros-dual-zone", "Qué Cabe Exactamente en Cada Cajón de 4.5 Litros de una Dual Zone", "que cabe en cajon 4.5 litros"],
  ["como-limpiar-resistencia-horno-freidora-puerta", "Cómo Limpiar las Resistencias Superiores e Inferiores de un Horno Freidora", "limpiar resistencias horno freidora"],
  ["potencia-electrica-necesaria-hornos-freidora-2400w", "Instalación Eléctrica y Amperaje para Equipos Dual Zone de 2400–2800 W", "amperaje freidora doble cesta 2400w"],
  ["modo-match-cook-cuando-usarlo", "Cuándo Usar Match Cook en Lugar de Sync Finish en tu Freidora Dual Zone", "cuando usar match cook air fryer"],
  ["como-recalentar-dos-platos-en-doble-cesta", "Cómo Recalentar Dos Platos Distintos a la Vez en Doble Cesta Sin Resecarlos", "recalentar dos platos doble cesta"],
  ["horno-freidora-para-reposteria-moldes-aptos", "Qué Moldes Metálicos y de Vidrio Caben en Hornos Freidora de 12 L a 25 L", "moldes aptos horno freidora"],
  ["diferencia-doble-resistencia-vs-doble-cesta", "Doble Resistencia vs Doble Cesta: ¿Qué Innovación Te Conviene Más?", "doble resistencia vs doble cesta"],
  ["mantenimiento-juntas-puerta-horno-freidora", "Mantenimiento de Bisagras, Juntas y Rejillas en Hornos Freidora de Sobremesa", "mantenimiento puerta horno freidora"],
  ["como-evitar-que-se-queme-arriba-horno-freidora", "Cómo Evitar que la Comida se Queme en la Bandeja Superior del Horno Freidora", "evitar quemar bandeja superior horno freidora"],
  ["funcion-fermentar-horno-freidora-pan-casero", "Cómo Fermentar Masa de Pizza y Pan Casero en un Horno Freidora a 35–40 °C", "fermentar masa horno freidora"],
  ["que-alimentos-quedan-mejor-en-horno-freidora", "12 Alimentos que Quedan Mejor en Horno Freidora que en Freidora de Cesta", "alimentos mejores en horno freidora"],
  ["que-alimentos-quedan-mejor-en-cesta-tradicional", "10 Alimentos que Quedan Más Crujientes en Freidora de Cesta que en Horno Air Fryer", "alimentos mejores en cesta air fryer"],
  ["como-elegir-entre-doble-cesta-8l-y-10l", "Doble Cesta de 8 L vs 10 L: Diferencia en Ancho de Encimera y Raciones", "doble cesta 8l vs 10l diferencias"],
  ["ventajas-freidora-doble-cesta-batch-cooking", "Planificación de Batch Cooking en 45 Minutos con Freidora de Doble Cesta", "batch cooking con doble cesta"],
];
for (const [slug, title, kw] of HORNOS_INFO) {
  addItem("hornos-y-doble-cesta", "informational", title, kw, slug);
}

// =========================================================================
// 3. COMPARATIVAS Y MARCAS (T: 175, I: 30)
// =========================================================================
// Brand vs Brand matchups (14 top brands -> 70 distinct pairwise duels!)
const COMP_BRANDS = [
  ["cosori", "Cosori"],
  ["ninja", "Ninja"],
  ["cecotec", "Cecotec"],
  ["philips", "Philips"],
  ["xiaomi", "Xiaomi"],
  ["moulinex", "Moulinex"],
  ["tefal", "Tefal"],
  ["instant-vortex", "Instant Vortex"],
  ["oster", "Oster"],
  ["gourmia", "Gourmia"],
  ["princess", "Princess"],
  ["russell-hobbs", "Russell Hobbs"],
  ["aigostar", "Aigostar"],
  ["taurus", "Taurus"],
];
for (let i = 0; i < COMP_BRANDS.length; i++) {
  for (let j = i + 1; j < COMP_BRANDS.length; j++) {
    const [s1, n1] = COMP_BRANDS[i];
    const [s2, n2] = COMP_BRANDS[j];
    const slug = `${s1}-vs-${s2}-freidora-de-aire`;
    addItem("comparativas", "transactional", `${n1} vs ${n2}: Comparativa de Freidoras de Aire en Potencia, Cesta y Precio`, `${n1.toLowerCase()} vs ${n2.toLowerCase()} freidora de aire`, slug, { meta: { brandA: n1, brandB: n2 } });
  }
}

// Individual Flagship Model Reviews in comparativas (~85 distinct best-selling models)
const MODEL_REVIEWS = [
  ["cosori-turboblaze-6l-analisis", "Cosori TurboBlaze 6 L (Motor DC): Análisis Completo, Prueba de Ruido y Opinión", "cosori turboblaze 6l analisis"],
  ["cosori-dual-blaze-6-4l-analisis", "Cosori Dual Blaze 6.4 L (Doble Resistencia): Análisis y Opiniones Reales", "cosori dual blaze 6.4l opiniones"],
  ["cosori-pro-le-4-7l-analisis", "Cosori Pro LE 4.7 L: Análisis de la Freidora Más Equilibrada para 2–4 Personas", "cosori pro le 4.7l analisis"],
  ["cosori-lite-3-8l-smart-analisis", "Cosori Lite 3.8 L Smart: Prueba de Rendimiento para 1–2 Personas", "cosori lite 3.8l analisis"],
  ["cosori-cp158-af-5-5l-chef-edition", "Cosori Chef Edition 5.5 L (CP158-AF): ¿Sigue Valiendo la Pena?", "cosori chef edition 5.5l cp158"],
  ["cosori-pro-iii-dual-blaze-smart", "Cosori Pro III Dual Blaze Smart: Diferencias con la Dual Blaze Estándar", "cosori pro iii dual blaze"],
  ["cosori-iconic-6-2l-acero-inoxidable", "Cosori Iconic Acero Inoxidable y Cerámica: Análisis Sin PFAS", "cosori iconic acero inoxidable"],
  ["cosori-turbo-tower-pro-10-8l", "Cosori Turbo Tower Pro 10.8 L: Análisis de Doble Cesta Apilada", "cosori turbo tower pro 10.8l"],
  ["ninja-air-fryer-max-pro-af180eu-6-2l", "Ninja Air Fryer MAX Pro AF180EU (6.2 L): Análisis del Modo 240 °C", "ninja max pro af180eu 6.2l"],
  ["ninja-air-fryer-af100eu-3-8l", "Ninja AF100EU (3.8 L): Análisis de la Freidora Compacta con Revestimiento Cerámico", "ninja af100eu 3.8l analisis"],
  ["ninja-air-fryer-max-af160eu-5-2l", "Ninja MAX AF160EU (5.2 L): Análisis y Comparativa Frente a la AF180EU", "ninja max af160eu 5.2l"],
  ["ninja-crispi-freidora-cristal-portatil", "Ninja Crispi de Cristal Borosilicato: Análisis de la Air Fryer Portátil Sin Teflón", "ninja crispi freidora cristal"],
  ["ninja-speedi-10-en-1-on400eu", "Ninja Speedi 10 en 1 (ON400EU): Comidas Completas al Vapor + Air Fry en 15 Min", "ninja speedi on400eu analisis"],
  ["ninja-combi-12-en-1-sfp700eu", "Ninja Combi 12 en 1 (SFP700EU): Análisis del Multicooker Horno Air Fryer", "ninja combi sfp700eu analisis"],
  ["cecotec-cecofry-bombastik-6000", "Cecotec Cecofry Bombastik 6000 (6 L): Análisis, Pros y Contras Reales", "cecotec cecofry bombastik 6000"],
  ["cecotec-cecofry-full-inox-5500-pro", "Cecotec Cecofry Full Inox 5500 Pro: Análisis con Accesorios Incluidos", "cecotec cecofry full inox 5500 pro"],
  ["cecotec-cecofry-full-inoxblack-5500-pro", "Cecotec Cecofry Full InoxBlack 5500 Pro: Diferencias y Opinión", "cecotec cecofry inoxblack 5500 pro"],
  ["cecotec-cecofry-advance-5000", "Cecotec Cecofry Advance 5000 (5.5 L): Análisis Calidad-Precio", "cecotec cecofry advance 5000"],
  ["cecotec-cecofry-fantastik-window-6500", "Cecotec Cecofry Fantastik Window 6500 (6.5 L): Prueba con Ventana", "cecotec cecofry fantastik window 6500"],
  ["cecotec-cecofry-pixel-2500-touch", "Cecotec Cecofry Pixel 2500 Touch (2.5 L): Análisis Compacta Económica", "cecotec cecofry pixel 2500"],
  ["cecotec-cecofry-neon-5000", "Cecotec Cecofry Neon 5000 (5 L): Análisis y Comparativa en Gama Entrada", "cecotec cecofry neon 5000"],
  ["cecotec-cecofry-rain-5-5l-pulverizador", "Cecotec Cecofry Rain (5.5 L) con Dosificador de Aceite Integrado: Análisis", "cecotec cecofry rain dosificador aceite"],
  ["cecotec-cecofry-fire-dome-6000", "Cecotec Cecofry Fire Dome 6000 (Doble Resistencia): Opinión Técnica", "cecotec cecofry fire dome 6000"],
  ["philips-airfryer-serie-3000-l-4-1l", "Philips Airfryer Serie 3000 (4.1 L HD9252): Análisis de Rapid Air", "philips airfryer hd9252 serie 3000"],
  ["philips-airfryer-serie-3000-xl-6-2l", "Philips Airfryer Serie 3000 XL (6.2 L HD9270): Análisis Familiar", "philips airfryer hd9270 6.2l"],
  ["philips-airfryer-serie-5000-xxl-7-2l", "Philips Airfryer Serie 5000 XXL Connected (7.2 L HD9285): Prueba WiFi", "philips airfryer serie 5000 xxl 7.2l"],
  ["philips-airfryer-serie-7000-xxl-combi", "Philips Airfryer Combi Serie 7000 XXL (8.3 L): Análisis con Termómetro", "philips airfryer serie 7000 xxl"],
  ["philips-airfryer-serie-2000-na230-6-2l", "Philips Airfryer Serie 2000 (6.2 L NA230 con Ventana): Análisis", "philips airfryer serie 2000 na230"],
  ["xiaomi-smart-air-fryer-pro-4l", "Xiaomi Smart Air Fryer Pro 4 L: Análisis de Ventana, App Mi Home y 40–200 °C", "xiaomi smart air fryer pro 4l"],
  ["xiaomi-smart-air-fryer-6-5l", "Xiaomi Smart Air Fryer 6.5 L (220 °C): Análisis Completo y Desengrase", "xiaomi smart air fryer 6.5l"],
  ["xiaomi-essential-air-fryer-6l", "Xiaomi Air Fryer Essential 6 L: Análisis del Modelo Económico de Xiaomi", "xiaomi air fryer essential 6l"],
  ["xiaomi-dual-zone-air-fryer-10l", "Xiaomi Dual Zone Air Fryer 10 L: Análisis de la Doble Cesta de Xiaomi", "xiaomi dual zone air fryer 10l"],
  ["moulinex-easy-fry-max-5l", "Moulinex Easy Fry Max 5 L (EZ2458): Análisis Silencioso y Compacto", "moulinex easy fry max 5l"],
  ["moulinex-easy-fry-mega-7-5l", "Moulinex Easy Fry Mega 7.5 L (EZ8558): Análisis para Familias", "moulinex easy fry mega 7.5l"],
  ["moulinex-easy-fry-grill-steam-6-5l", "Moulinex Easy Fry Grill & Steam (6.5 L): 3 en 1 con Vapor y Parrilla", "moulinex easy fry grill steam"],
  ["moulinex-easy-fry-essential-3-5l", "Moulinex Easy Fry Essential 3.5 L: Análisis de Rueda Analógica Económica", "moulinex easy fry essential 3.5l"],
  ["tefal-easy-fry-grill-2-en-1-4-2l", "Tefal Easy Fry & Grill 2 en 1 (4.2 L): Análisis con Rejilla de Fundición", "tefal easy fry grill 4.2l"],
  ["tefal-actifry-genius-xl-pala", "Tefal ActiFry Genius XL (Pala Automática): ¿Compensa Frente a Cesta Clásica?", "tefal actifry genius xl analisis"],
  ["tefal-easy-fry-xxl-5-6l", "Tefal Easy Fry XXL 5.6 L con Separador Flexcook: Análisis", "tefal easy fry xxl 5.6l"],
  ["instant-vortex-plus-6-en-1-clearcook-5-7l", "Instant Vortex Plus 6 en 1 ClearCook (5.7 L) con Filtro OdorErase: Análisis", "instant vortex plus clearcook 5.7l"],
  ["instant-vortex-mini-2l", "Instant Vortex Mini 2 L: Análisis para 1 Persona y Cocinas Diminutas", "instant vortex mini 2l"],
  ["oster-freidora-aire-4l-diamondforce", "Oster Freidora de Aire 4 L con Recubrimiento DiamondForce: Análisis", "oster freidora 4l diamondforce"],
  ["oster-freidora-aire-digital-7-5l", "Oster Freidora de Aire Digital 7.5 L: Prueba Familiar para Latam y USA", "oster freidora digital 7.5l"],
  ["gourmia-gaf686-6qt-analisis", "Gourmia GAF686 6 Qt (5.7 L): Análisis del Éxito Calidad-Precio en USA", "gourmia gaf686 6qt analisis"],
  ["gourmia-gaf798-7qt-analisis", "Gourmia GAF798 7 Qt (6.6 L): Prueba de Potencia y Facilidad de Limpieza", "gourmia gaf798 7qt analisis"],
  ["gourmia-gaf858-8qt-window", "Gourmia 8 Qt con Ventana y Luz: Análisis Familiar Económico", "gourmia 8qt ventana analisis"],
  ["princess-182020-xl-3-2l", "Princess 182020 Aerofryer XL (3.2 L): Análisis de un Clásico Compacto", "princess 182020 aerofryer xl"],
  ["princess-182025-xxl-4-5l", "Princess 182025 Digital Aerofryer XXL (4.5 L): Opinión y Durabilidad", "princess 182025 xxl"],
  ["princess-182050-xxxl-5-2l", "Princess 182050 XXXL (5.2 L): Análisis y Comparativa Actual", "princess 182050 5.2l"],
  ["russell-hobbs-satisfry-4l", "Russell Hobbs Satisfry 4 L: Análisis de Rapidez y Bajo Consumo", "russell hobbs satisfry 4l"],
  ["russell-hobbs-satisfry-extra-large-8l", "Russell Hobbs Satisfry 8 L Extra Large: Prueba para 5–6 Personas", "russell hobbs satisfry 8l"],
  ["aigostar-cube-7l-smart", "Aigostar Cube Smart 7 L: Análisis de Gran Capacidad Económica", "aigostar cube 7l analisis"],
  ["aigostar-hayden-pro-3-5l", "Aigostar Hayden Pro 3.5 L: Análisis de Gama de Entrada", "aigostar hayden pro 3.5l"],
  ["create-fryer-air-pro-5-5l", "Create Fryer Air Pro 5.5 L: Análisis de Diseño Minimalista y Rendimiento", "create fryer air pro 5.5l"],
  ["fritaire-freidora-cristal-autolimpiable", "Fritaire 5 Qt de Cristal: Análisis a Fondo Sin Teflón ni PFAS", "fritaire freidora cristal analisis"],
  ["taurus-air-fry-digital-6-5l", "Taurus Air Fry Digital 6.5 L: Análisis, Consumo y Opinión", "taurus air fry digital 6.5l"],
  ["haier-i-master-serie-5-7l", "Haier I-Master Serie 5 (7 L con Ventana): Análisis de Gama Alta", "haier i master serie 5 7l"],
  ["ufesa-twister-5l-y-phoenix-6l", "Ufesa Phoenix 6 L y Twister 5 L: Análisis de Freidoras Económicas en España", "ufesa phoenix 6l analisis"],
  ["tristar-fr-6996-xxl-5-2l", "Tristar FR-6996 Crispy Fryer XXL (5.2 L): Análisis de Modelo Barato", "tristar fr 6996 xxl"],
  ["proscenic-t21-t22-smart-5l", "Proscenic T22 Smart 5 L: Análisis de Bajo Ruido y Control por App", "proscenic t22 smart 5l"],
  ["ultenic-k10-5l-smart", "Ultenic K10 Smart 5 L: Análisis Calidad-Precio con App y Alexa", "ultenic k10 5l analisis"],
  ["medion-freidora-aire-5-2l", "Medion Freidora de Aire Digital 5.2 L: Opinión y Rendimiento", "medion freidora de aire 5.2l"],
  ["silvercrest-lidl-freidora-aire-alternativas", "Freidora de Aire Silvercrest (Lidl): Análisis y Mejores Alternativas en Amazon", "freidora aire silvercrest lidl alternativas"],
  ["carrefour-mandine-freidora-aire-alternativas", "Freidora de Aire Carrefour (Mandine): Análisis y Alternativas Superiores", "freidora aire carrefour mandine alternativas"],
  ["chefman-turbofry-touch-8qt-analisis", "Chefman TurboFry Touch 8 Qt (7.6 L): Análisis de Doble Ventana y Precio", "chefman turbofry touch 8qt"],
  ["dash-tasti-crisp-2-6qt-analisis", "Dash Tasti-Crisp 2.6 Qt: Análisis de Mini Freidora para 1 Persona", "dash tasti crisp 2.6qt"],
  ["cuisinart-air-200-6qt-analisis", "Cuisinart AIR-200 (5.7 L): Análisis de Freidora de Cesta de Alta Precisión", "cuisinart air 200 analisis"],
  ["powerxl-vortex-pro-8qt-analisis", "PowerXL Vortex Pro 8 Qt: Análisis, Pros y Contras Reales", "powerxl vortex pro 8qt"],
  ["kalorik-maxx-26qt-horno-freidora", "Kalorik MAXX 26 Qt Horno Freidora: Análisis de Puerta Francesa y 260 °C", "kalorik maxx 26qt analisis"],
  ["black-decker-purify-freidora-aire", "Black+Decker Purify Freidora de Aire: Análisis en Gama Económica", "black decker purify freidora aire"],
  ["hamilton-beach-freidora-aire-digital-5l", "Hamilton Beach Freidora de Aire Digital 5 L: Análisis para América", "hamilton beach freidora aire 5l"],
  ["bella-pro-series-8qt-analisis", "Bella Pro Series 8 Qt Acero Inoxidable: Análisis Calidad-Precio USA", "bella pro series 8qt"],
  ["dreame-mijia-freidoras-aire-alternativas", "Alternativas a Mijia y Xiaomi: Mejores Freidoras Minimalistas Blancas", "alternativas xiaomi freidora blanca"],
  ["cosori-turboblaze-6l-vs-cosori-dual-blaze-6-4l", "Cosori TurboBlaze 6 L vs Cosori Dual Blaze 6.4 L: Motor DC vs Doble Resistencia", "cosori turboblaze vs dual blaze"],
  ["cosori-turboblaze-6l-vs-ninja-max-pro-6-2l", "Cosori TurboBlaze 6 L vs Ninja MAX Pro 6.2 L: Duelo de Líderes 6 Litros", "cosori turboblaze vs ninja max pro"],
  ["cosori-pro-le-4-7l-vs-xiaomi-pro-4l", "Cosori Pro LE 4.7 L vs Xiaomi Smart Pro 4 L: Comparativa para 2–3 Personas", "cosori pro le 4.7l vs xiaomi pro 4l"],
  ["philips-5000-xxl-vs-cosori-dual-blaze", "Philips Serie 5000 XXL (7.2 L) vs Cosori Dual Blaze (6.4 L)", "philips 5000 xxl vs cosori dual blaze"],
  ["cecotec-bombastik-6000-vs-cosori-turboblaze-6l", "Cecotec Bombastik 6000 vs Cosori TurboBlaze 6 L: 60 € vs 140 €", "cecotec bombastik vs cosori turboblaze"],
  ["xiaomi-6-5l-vs-cecotec-bombastik-6000", "Xiaomi Smart 6.5 L vs Cecotec Bombastik 6000: Comparativa Gama Media", "xiaomi 6.5l vs cecotec bombastik"],
  ["moulinex-easy-fry-max-5l-vs-cosori-pro-le", "Moulinex Easy Fry Max 5 L vs Cosori Pro LE 4.7 L: Ruido y Acabados", "moulinex easy fry max vs cosori pro le"],
  ["instant-vortex-5-7l-vs-cosori-turboblaze-6l", "Instant Vortex Plus ClearCook 5.7 L vs Cosori TurboBlaze 6 L", "instant vortex vs cosori turboblaze"],
  ["ninja-crispi-vs-fritaire-cristal", "Ninja Crispi vs Fritaire: Duelo de Freidoras de Aire de Cristal Sin Teflón", "ninja crispi vs fritaire"],
  ["gourmia-7qt-vs-cosori-turboblaze", "Gourmia 7 Qt vs Cosori TurboBlaze 6 Qt: Mejor Compra en EE. UU.", "gourmia 7qt vs cosori turboblaze"],
  ["philips-3000-xl-vs-moulinex-mega-7-5l", "Philips Serie 3000 XL (6.2 L) vs Moulinex Easy Fry Mega (7.5 L)", "philips 3000 xl vs moulinex mega"],
  ["cecotec-full-inox-5500-vs-cosori-cp158", "Cecotec Full Inox 5500 Pro vs Cosori Chef Edition 5.5 L", "cecotec full inox 5500 vs cosori 5.5l"],
];
for (const [slug, title, kw] of MODEL_REVIEWS) {
  addItem("comparativas", "transactional", title, kw, slug);
}

// Informational in comparativas (30)
const COMP_INFO = [
  ["que-marca-freidora-aire-dura-mas-fiabilidad", "Qué Marcas de Freidoras de Aire Tienen Menor Tasa de Averías y Mejor Durabilidad", "que marca freidora aire dura mas"],
  ["servicio-tecnico-garantia-cosori-ninja-cecotec-philips", "Servicio Técnico y Repuestos en España y Latam: Cosori vs Ninja vs Cecotec vs Philips", "servicio tecnico cosori ninja cecotec philips"],
  ["diferencias-reales-gama-baja-media-alta-air-fryer", "Freidora de 50 € vs 120 € vs 220 €: Qué Cambia Realmente por Dentro", "freidora 50 euros vs 150 euros diferencias"],
  ["marcas-freidoras-aire-sin-teflon-certificadas", "Qué Marcas Fabrican Freidoras de Aire Realmente Libres de PTFE y PFAS", "marcas freidoras aire sin teflon"],
  ["cosori-donde-se-fabrica-calidad-materiales", "Quién Fabrica Cosori y Cómo Evalúa la Seguridad Alimentaria de sus Cestas", "quien fabrica cosori calidad"],
  ["ninja-sharkninja-tecnologia-calidad-materiales", "Tecnología SharkNinja en Freidoras de Aire: Por Qué Destacan en Potencia", "ninja freidora aire calidad tecnologia"],
  ["philips-inventora-airfryer-sigue-siendo-lider", "Philips Inventó la Airfryer: ¿Sigue Justificando su Precio Hoy?", "philips airfryer merece la pena"],
  ["cecotec-cecofry-guia-entender-gamas-modelos", "Guía para Entender Todas las Gamas de Cecotec Cecofry Sin Confundirte", "diferencias modelos cecotec cecofry"],
  ["xiaomi-freidoras-aire-ecosistema-mi-home", "Cómo Funciona el Ecosistema Xiaomi Mi Home en Freidoras de Aire", "xiaomi mi home freidora de aire"],
  ["moulinex-vs-tefal-son-la-misma-marca", "Moulinex vs Tefal (Groupe SEB): Diferencias Reales en Freidoras de Aire", "moulinex vs tefal diferencias freidora"],
  ["instant-brands-vortex-historia-fiabilidad", "Instant Vortex: De los Creadores de Instant Pot a las Air Fryers ClearCook", "instant vortex fiabilidad marca"],
  ["mejores-marcas-freidoras-aire-latinoamerica", "Marcas de Freidoras de Aire con Mejor Disponibilidad y Soporte en Latinoamérica", "mejores marcas freidoras latinoamerica"],
  ["mejores-marcas-freidoras-aire-espana", "Ranking de Marcas de Freidoras de Aire Más Fiables en España", "mejores marcas freidoras espana"],
  ["repuestos-cestas-compatibles-por-marca", "Disponibilidad de Cestas y Rejillas de Repuesto por Marca (Tabla Comparativa)", "repuestos cestas por marca air fryer"],
  ["como-detectar-freidora-aire-falsificada-o-clon", "Cómo Distinguir un Modelo Original de Clones Genéricos de Baja Calidad", "detectar freidora aire clon generica"],
  ["precision-temperatura-marcas-freidoras-aire", "Qué Marcas Mantienen Mejor la Temperatura Exacta Sin Oscilaciones", "precision temperatura marcas air fryer"],
  ["ruido-comparado-por-marca-decibelios", "Comparativa de Ruido Real (dB) Entre Cosori, Ninja, Philips, Xiaomi y Cecotec", "ruido decibelios marcas freidora aire"],
  ["consumo-energetico-comparado-por-marca", "Consumo Eléctrico Medido por Marca: Eficiencia Térmica en 20 Minutos", "consumo electrico marcas freidora aire"],
  ["facilidad-limpieza-comparada-por-marca", "Qué Marcas Tienen las Cestas Más Fáciles de Limpiar y Menos Rincones", "marcas freidoras mas faciles de limpiar"],
  ["apps-recetarios-cosori-vesync-philips-homeid-xiaomi", "VeSync (Cosori) vs HomeID (Philips) vs Mi Home (Xiaomi): Mejor App de Recetas", "comparativa apps cosori philips xiaomi"],
  ["por-que-ninja-calienta-mas-rapido", "Por Qué las Freidoras Ninja Cocinan Más Rápido y Cómo Ajustar Recetas", "por que ninja cocina mas rapido"],
  ["recubrimiento-ceramico-ninja-vs-teflon-cosori", "Cerámica de Ninja vs Antiadherente de Cosori: Desgaste Tras 1 Año de Uso", "ceramica ninja vs antiadherente cosori"],
  ["que-modelo-cosori-elegir-guia-rapida", "Mapa de Modelos Cosori: Lite vs Pro LE vs TurboBlaze vs Dual Blaze vs TwinFry", "diferencias modelos cosori freidora"],
  ["que-modelo-ninja-elegir-guia-rapida", "Mapa de Modelos Ninja: AF100 vs MAX Pro vs AF300 vs AF400 vs FlexDrawer vs DoubleStack", "diferencias modelos ninja freidora"],
  ["que-modelo-philips-elegir-serie-2000-3000-5000-7000", "Mapa de Philips Airfryer: Serie 2000 vs 3000 vs 5000 vs 7000 Combi", "diferencias philips serie 2000 3000 5000 7000"],
  ["que-modelo-xiaomi-elegir-4l-vs-6l-vs-6-5l-vs-10l", "Mapa de Xiaomi Air Fryer: Pro 4 L vs Essential 6 L vs Smart 6.5 L vs Dual 10 L", "diferencias modelos xiaomi air fryer"],
  ["oster-vs-gourmia-vs-ninja-mercado-usa", "Oster vs Gourmia vs Ninja: Panorama Real en EE. UU., México y Colombia", "oster vs gourmia vs ninja"],
  ["como-comparamos-freidoras-criterios-tecnicos", "Criterios Técnicos de Prueba: Cómo Evaluamos Dorado, Ruido y Eficiencia", "como evaluar una freidora de aire"],
  ["errores-al-comprar-freidora-solo-por-litros", "Por Qué Comparar Freidoras Solo por Litros Engaña (Importa el Área de Base)", "area base vs litros freidora aire"],
  ["freidoras-supermercado-vs-marcas-especializadas", "Freidoras de Supermercado (Lidl, Aldi, Carrefour) vs Marcas Especializadas", "freidoras supermercado vs marcas"],
];
for (const [slug, title, kw] of COMP_INFO) {
  addItem("comparativas", "informational", title, kw, slug);
}

// =========================================================================
// 4. ACCESORIOS Y SPRAYS (T: 165, I: 55)
// =========================================================================
const ACC_CORE_T = [
  ["papel-pergamino-perforado-cuadrado-20-cm", "Mejores Papeles Pergamino Perforados Cuadrados de 20 cm (Para 5–6.5 L)", "papel pergamino cuadrado 20 cm freidora"],
  ["papel-pergamino-perforado-redondo-16-20-cm", "Mejores Papeles de Horno Redondos para Freidoras de Aire de 3 a 5 L", "papel horno redondo freidora aire"],
  ["papel-pergamino-rectangular-doble-cesta", "Mejores Papeles Pergamino Rectangulares para Freidoras de Doble Cesta (Ninja / Cecotec)", "papel pergamino doble cesta rectangular"],
  ["papel-pergamino-sin-blanquear-ecologico", "Mejores Papeles para Freidora de Aire Sin Blanquear (Sin Cloro ni PFAS)", "papel freidora aire sin blanquear"],
  ["papel-horno-borde-alto-tipo-bandeja", "Mejores Bandejas de Papel Desechable con Borde Alto para Air Fryer", "bandejas papel borde alto freidora"],
  ["moldes-silicona-cuadrados-20-cm", "Mejores Moldes de Silicona Cuadrados de 20 cm para Cosori y Cecotec 5.5–6.5 L", "molde silicona cuadrado 20 cm freidora"],
  ["moldes-silicona-rectangulares-doble-cesta", "Mejores Moldes de Silicona Rectangulares para Ninja Dual Zone y Doble Cesta", "moldes silicona doble cesta ninja"],
  ["moldes-silicona-redondos-pequenos-3-4l", "Mejores Moldes de Silicona Redondos para Freidoras Pequeñas (2 a 4 L)", "molde silicona redondo freidora pequena"],
  ["moldes-silicona-xxl-22-24-cm", "Mejores Moldes de Silicona Grandes XXL (22–24 cm) para Freidoras de 7 a 10 L", "molde silicona grande xxl freidora"],
  ["moldes-silicona-con-separador-central", "Mejores Moldes de Silicona Divididos en 2 Compartimentos para Air Fryer", "molde silicona con separador freidora"],
  ["moldes-bizcocho-desmontables-freidora-aire", "Mejores Moldes Desmontables de Repostería para Bizcochos y Tartas en Air Fryer", "molde desmontable bizcocho freidora aire"],
  ["moldes-magdalenas-muffins-silicona-air-fryer", "Mejores Moldes de Silicona para Magdalenas, Muffins y Cupcakes en Air Fryer", "moldes magdalenas muffins freidora aire"],
  ["moldes-flan-ramekines-ceramica-air-fryer", "Mejores Ramequines de Cerámica y Vidrio para Flan y Huevos en Freidora de Aire", "ramekines ceramica freidora de aire"],
  ["moldes-pan-molde-rectangular-air-fryer", "Mejores Moldes de Pan de Molde y Plum Cake Aptos para Freidora de Aire", "molde pan de molde freidora aire"],
  ["moldes-donuts-y-gofres-silicona-air-fryer", "Mejores Moldes de Silicona para Donuts y Gofres Saludables en Freidora de Aire", "moldes donuts gofres freidora aire"],
  ["moldes-huevo-escalfado-huevos-air-fryer", "Mejores Moldes de Silicona para Huevos al Plato y Muffins de Huevo en Air Fryer", "moldes huevos freidora de aire"],
  ["moldes-pizza-perforados-freidora-aire", "Mejores Bandejas Perforadas para Pizza Crujiente en Freidora de Aire", "bandeja perforada pizza freidora aire"],
  ["pulverizador-aceite-vidrio-oscuro-uv", "Mejores Pulverizadores de Aceite de Vidrio Oscuro (Protección UV para AOVE)", "pulverizador aceite vidrio oscuro"],
  ["pulverizador-aceite-2-en-1-spray-y-vertedor", "Mejores Aceiteras 2 en 1 con Spray Pulverizador y Vertedor Antigoteo", "aceitera spray 2 en 1 freidora aire"],
  ["pulverizador-aceite-acero-inoxidable-spray", "Mejores Pulverizadores de Aceite en Acero Inoxidable Sin Propelentes", "pulverizador aceite acero inoxidable"],
  ["pulverizador-aceite-boquilla-abanico-fino", "Mejores Sprays de Aceite con Boquilla de Niebla Ultrafina Sin Goteo", "spray aceite niebla fina sin goteo"],
  ["brochas-silicona-aceite-alta-temperatura", "Mejores Brochas de Silicona Resistentes al Calor para Pincelar Aceite", "brocha silicona cocina alta temperatura"],
  ["rejillas-doble-altura-acero-inoxidable-cuadradas", "Mejores Rejillas de Doble Altura Cuadradas de Acero Inox 304 para Air Fryer", "rejilla doble altura cuadrada freidora"],
  ["rejillas-con-pinchos-brochetas-air-fryer", "Mejores Soportes con Pinchos y Brochetas de Acero Inoxidable para Air Fryer", "soporte brochetas freidora de aire"],
  ["rejillas-deshidratador-apilables-3-niveles", "Mejores Rejillas Apilables de 3 Niveles para Deshidratar en Freidora de Aire", "rejillas apilables deshidratar air fryer"],
  ["rejillas-tostador-pan-freidora-aire", "Mejores Soportes Tostadores de Rebanadas de Pan para Freidora de Aire", "soporte tostador pan freidora aire"],
  ["pinzas-punta-silicona-antiarana-air-fryer", "Mejores Pinzas de Cocina con Punta de Silicona para No Rayar la Cesta", "pinzas punta silicona freidora aire"],
  ["espatulas-silicona-resistentes-calor-air-fryer", "Mejores Espátulas de Silicona Monobloque para Servir Sin Dañar el Antiadherente", "espatulas silicona antiadherente"],
  ["guantes-manoplas-silicona-horno-air-fryer", "Mejores Manoplas y Agarradores de Silicona Antideslizantes para Sacar Moldes", "manoplas silicona freidora aire"],
  ["pinzas-extractoras-platos-moldes-calientes", "Mejores Pinzas Extractoras para Sacar Moldes y Platos Calientes de la Cesta", "pinza extractora platos calientes air fryer"],
  ["imanes-sujeta-papel-silicona-air-fryer", "Mejores Imanes de Silicona para Sujetar el Papel Pergamino Sin que Vuele", "imanes sujeta papel freidora aire"],
  ["bandejas-deslizantes-encimera-freidora-aire", "Mejores Bandejas Deslizantes con Ruedas para Mover la Freidora en la Encimera", "bandeja deslizante freidora aire"],
  ["tabla-magnetica-tiempos-coccion-nevera", "Mejores Guías Magnéticas de Tiempos y Temperaturas de Air Fryer para la Nevera", "tabla magnetica tiempos freidora aire"],
  ["fuentes-vidrio-borosilicato-pyrex-air-fryer", "Mejores Fuentes de Vidrio Borosilicato (Pyrex) Compatibles con Freidora de Aire", "fuentes vidrio pyrex freidora aire"],
  ["recipientes-acero-inoxidable-air-fryer", "Mejores Bandejas y Moldes de Acero Inoxidable 304 para Freidora de Aire", "bandejas acero inoxidable freidora aire"],
  ["cepillos-limpieza-silicona-cerdas-suaves-cesta", "Mejores Cepillos de Cerdas Suaves para Limpiar la Rejilla y Resistencia Sin Rayar", "cepillo suave limpiar freidora aire"],
  ["desengrasantes-ecologicos-seguros-air-fryer", "Mejores Desengrasantes Suaves Sin Sosa Cáustica para Freidoras de Aire", "desengrasante seguro freidora de aire"],
  ["cestas-repuesto-cosori-compatibles", "Cestas y Rejillas de Repuesto Compatibles con Freidoras Cosori (4.7–6.4 L)", "repuesto cesta rejilla cosori"],
  ["cestas-repuesto-ninja-dual-zone", "Rejillas Crisper y Topes de Silicona de Repuesto para Ninja Dual Zone", "repuesto rejilla topes silicona ninja"],
  ["cestas-repuesto-cecotec-cecofry", "Rejillas y Topes de Goma de Repuesto para Cecotec Cecofry", "repuesto rejilla topes cecotec cecofry"],
  ["cestas-repuesto-philips-airfryer", "Cestas, Accesorios Grill y Moldes Originales/Compatibles para Philips Airfryer", "accesorios repuesto philips airfryer"],
  ["cestas-repuesto-xiaomi-smart-air-fryer", "Rejillas y Moldes Compatibles con Xiaomi Smart Air Fryer (4 L y 6.5 L)", "accesorios compatibles xiaomi air fryer"],
  ["topes-goma-silicona-repuesto-rejilla-air-fryer", "Mejores Topes de Silicona de Repuesto para Patas de Rejilla de Freidora", "topes silicona repuesto rejilla freidora"],
  ["fundas-protectoras-polvo-freidora-aire", "Mejores Fundas Protectoras Antipolvo para Guardar tu Freidora de Aire", "funda protectora freidora aire"],
  ["bascula-cocina-digital-precision-recetas", "Mejores Básculas Digitales de Cocina para Clavar Gramajes en Air Fryer", "bascula digital cocina precision"],
  ["cortador-mandolina-patatas-bastones-air-fryer", "Mejores Cortadores de Patatas en Bastones Uniformes para Freidora de Aire", "cortador patatas bastones freidora aire"],
  ["centrifugadora-secar-verduras-patatas-crujientes", "Mejores Centrifugadoras de Verduras para Secar Patatas Antes de la Air Fryer", "centrifugadora secar verduras patatas"],
  ["recetarios-libros-freidora-de-aire-espanol", "Mejores Libros de Recetas de Freidora de Aire en Español (Saludables y Diarias)", "mejores libros recetas freidora de aire"],
  ["termometro-horno-interior-calibrar-air-fryer", "Mejores Termómetros de Cavidad para Medir la Temperatura Real de tu Air Fryer", "termometro cavidad calibrar air fryer"],
  ["termometro-bluetooth-inalambrico-asados-air-fryer", "Mejores Termómetros Inalámbricos Bluetooth para Asados y Pollo en Air Fryer", "termometro bluetooth inalambrico air fryer"],
];
for (const [slug, title, kw] of ACC_CORE_T) {
  addItem("accesorios", "transactional", title, kw, slug);
}

// Brand & Size specific accessory guides in accesorios (to fill up to 165 T with 100% distinct compatibility intent!)
const ACC_BRAND_COMPAT = [
  ["cosori-turboblaze-6l", "Cosori TurboBlaze 6 L"],
  ["cosori-dual-blaze-6-4l", "Cosori Dual Blaze 6.4 L"],
  ["cosori-pro-le-4-7l", "Cosori Pro LE 4.7 L"],
  ["cosori-cp158-5-5l", "Cosori 5.5 L (CP158)"],
  ["cosori-dual-zone-8-5l", "Cosori Dual Zone 8.5 L"],
  ["cosori-twinfry-10l", "Cosori TwinFry 10 L"],
  ["ninja-af300eu-7-6l", "Ninja Dual Zone AF300EU (7.6 L)"],
  ["ninja-af400eu-9-5l", "Ninja MAX Dual Zone AF400EU (9.5 L)"],
  ["ninja-flexdrawer-af500eu", "Ninja FlexDrawer AF500EU (10.4 L)"],
  ["ninja-doublestack-sl400eu", "Ninja DoubleStack XL (9.5 L)"],
  ["ninja-max-pro-af180eu", "Ninja MAX Pro 6.2 L"],
  ["cecotec-bombastik-6000", "Cecotec Cecofry Bombastik 6000"],
  ["cecotec-dual-9000", "Cecotec Cecofry Dual 9000"],
  ["cecotec-full-inox-5500", "Cecotec Full Inox 5500 Pro"],
  ["philips-serie-3000-6-2l", "Philips Serie 3000 XL (6.2 L)"],
  ["philips-serie-5000-7-2l", "Philips Serie 5000 XXL (7.2 L)"],
  ["philips-doble-cesta-9l", "Philips Serie 3000 Doble Cesta (9 L)"],
  ["xiaomi-pro-4l", "Xiaomi Smart Air Fryer Pro 4 L"],
  ["xiaomi-6-5l", "Xiaomi Smart Air Fryer 6.5 L"],
  ["moulinex-easy-fry-5l", "Moulinex Easy Fry Max 5 L"],
  ["moulinex-easy-fry-dual-8-3l", "Moulinex Easy Fry Dual 8.3 L"],
  ["tefal-dual-easy-fry", "Tefal Dual Easy Fry 8.3 L"],
  ["instant-vortex-5-7l", "Instant Vortex Plus 5.7 L"],
  ["oster-freidora-4l-7-5l", "Oster Freidoras de Aire (4 L y 7.5 L)"],
  ["gourmia-6qt-7qt-8qt", "Gourmia (6 Qt, 7 Qt y 8 Qt)"],
  ["princess-xl-xxl", "Princess Aerofryer XL y XXL"],
  ["russell-hobbs-satisfry", "Russell Hobbs Satisfry (4 L y 8 L)"],
  ["aigostar-cube-7l", "Aigostar Cube 7 L"],
  ["horno-freidora-12l-25l", "Hornos Freidora de Aire (12 L a 25 L)"],
];
for (const [ms, mname] of ACC_BRAND_COMPAT) {
  addItem("accesorios", "transactional", `Mejores Accesorios Compatibles para ${mname}: Medidas Exactas`, `accesorios compatibles ${mname.toLowerCase()}`, `accesorios-${ms}`);
  addItem("accesorios", "transactional", `Mejores Moldes de Silicona para ${mname} (Ajuste Exacto)`, `moldes silicona ${mname.toLowerCase()}`, `moldes-silicona-${ms}`);
  addItem("accesorios", "transactional", `Mejor Papel Pergamino a Medida para ${mname}`, `papel pergamino ${mname.toLowerCase()}`, `papel-pergamino-${ms}`);
  addItem("accesorios", "transactional", `Mejores Rejillas y Soportes de Doble Nivel para ${mname}`, `rejillas doble nivel ${mname.toLowerCase()}`, `rejillas-${ms}`);
}

// Informational in accesorios (55)
const ACC_INFO = [
  ["como-medir-cesta-freidora-comprar-moldes", "Cómo Medir el Interior de tu Cesta Antes de Comprar Moldes o Papel", "como medir cesta freidora para moldes"],
  ["molde-silicona-vs-papel-pergamino-cual-conviene", "Molde de Silicona vs Papel Pergamino en Air Fryer: Coste, Dorado y Seguridad", "molde silicona vs papel pergamino"],
  ["como-saber-si-molde-silicona-es-platino-seguro", "Cómo Saber si un Molde de Silicona es 100 % Platino Sin Rellenos (Prueba del Pellizco)", "como saber si silicona es platino segura"],
  ["por-que-no-usar-spray-aceite-aerosol-comercial", "Por Qué los Aerosoles Comerciales con Lecitina Arruinan el Antiadherente", "por que no usar spray aerosol comercial air fryer"],
  ["como-evitar-que-vuele-el-papel-en-freidora", "Cómo Evitar que el Papel de Horno Vuele hacia la Resistencia y se Queme", "evitar que vuele papel freidora aire"],
  ["se-puede-usar-papel-aluminio-freidora-de-aire", "¿Se Puede Usar Papel Aluminio en la Freidora de Aire? Reglas de Seguridad", "papel aluminio en freidora de aire"],
  ["se-puede-meter-vidrio-pyrex-freidora-de-aire", "¿Se Puede Meter Vidrio Templado o Pyrex en la Freidora de Aire?", "meter vidrio pyrex freidora de aire"],
  ["se-puede-meter-ceramica-barro-freidora-de-aire", "¿Se Pueden Meter Cazuelas de Cerámica o Barro en la Freidora de Aire?", "meter ceramica barro freidora de aire"],
  ["se-puede-meter-moldes-aluminio-desechables", "Moldes de Aluminio Desechables en Freidora de Aire: Cuándo Sí y Cuándo No", "moldes aluminio desechables freidora"],
  ["como-destapar-boquilla-pulverizador-aceite", "Cómo Destapar y Limpiar la Boquilla de un Pulverizador de Aceite de Vidrio", "como limpiar boquilla pulverizador aceite"],
  ["molde-silicona-quita-crujiente-como-evitarlo", "¿El Molde de Silicona Reduce el Crujiente? 5 Trucos para Compensarlo", "molde silicona quita crujiente"],
  ["como-quitar-olor-a-silicona-moldes-nuevos", "Cómo Quitar el Olor a Goma de los Moldes de Silicona Nuevos Antes de Estrenarlos", "quitar olor moldes silicona nuevos"],
  ["papel-perforado-vs-sin-perforar-diferencias", "Papel Perforado vs Papel Sin Perforar en Air Fryer: Flujo de Aire y Grasas", "papel perforado vs sin perforar air fryer"],
  ["como-usar-rejilla-doble-altura-sin-quemar-arriba", "Cómo Cocinar en Dos Niveles con Rejilla Metálica Sin Quemar la Capa Superior", "como usar rejilla doble altura air fryer"],
  ["temperatura-maxima-silicona-alimentaria-air-fryer", "Temperatura Máxima Real de la Silicona Alimentaria en Freidoras de Aire", "temperatura maxima silicona freidora"],
  ["accesorios-inutiles-freidora-aire-no-comprar", "7 Accesorios de Freidora de Aire que No Necesitas (y en Qué Sí Invertir)", "accesorios inutiles freidora de aire"],
  ["cuanto-dura-un-molde-de-silicona-senales-cambio", "Cuándo Renovar tus Moldes de Silicona: Señales de Degradación Térmica", "cuando cambiar moldes silicona"],
  ["como-limpiar-moldes-silicona-pegajosos", "Cómo Quitar la Grasa Pegajosa de los Moldes de Silicona con Bicarbonato", "limpiar moldes silicona pegajosos"],
  ["aceite-para-pulverizador-cual-obstruye-menos", "Qué Aceites Fluyen Mejor en Pulverizadores de Spray Sin Obstruir la Bomba", "que aceite usar en pulverizador spray"],
  ["como-usar-termometro-digital-en-air-fryer", "Dónde Clavar el Termómetro Digital en Pollo, Salmón y Carne en Air Fryer", "como usar termometro digital cocina"],
  ["que-poner-debajo-freidora-encimera-silestone-cuarzo", "Protección de Encimeras de Silestone y Cuarzo Bajo la Freidora de Aire", "proteger encimera silestone freidora aire"],
  ["que-poner-debajo-freidora-encimera-madera-laminada", "Cómo Proteger Encimeras de Madera o Laminadas del Calor de tu Air Fryer", "proteger encimera madera freidora aire"],
  ["como-cortar-papel-horno-rollo-para-air-fryer", "Cómo Cortar y Perforar Papel de Horno en Rollo para Adaptarlo a tu Cesta", "cortar papel horno rollo air fryer"],
  ["moldes-acero-inoxidable-vs-silicona-reposteria", "Moldes de Acero Inoxidable vs Silicona para Bizcochos en Freidora de Aire", "moldes acero vs silicona air fryer"],
  ["peligro-imanes-no-aptos-calor-air-fryer", "Precauciones con los Imanes Sujetapapel en Freidoras de Aire", "imanes papel freidora aire seguridad"],
  ["como-cambiar-topes-silicona-rejilla-freidora", "Por Qué Se Pierden los Topes de Silicona de la Rejilla y Cómo Sustituirlos", "cambiar topes silicona rejilla freidora"],
  ["diferencia-tapete-silicona-vs-molde-pared-alta", "Tapete Plano de Silicona vs Molde con Pared Alta: Cuál Mejora la Circulación", "tapete silicona vs molde pared alta"],
  ["brocha-silicona-vs-pulverizador-calorias", "Brocha de Silicona vs Pulverizador de Aceite: Cuánto Aceite Usa Cada Uno", "brocha vs pulverizador aceite calorias"],
  ["que-accesorios-usar-para-reposteria-air-fryer", "Kit Básico de Repostería en Freidora de Aire: Moldes, Rejilla y Termómetro", "accesorios reposteria freidora aire"],
  ["que-accesorios-usar-para-hacer-brochetas", "Cómo Usar Pinchos Metálicos y de Bambú en Freidora de Aire Sin Quemarlos", "pinchos brochetas freidora aire"],
  ["se-pueden-meter-flaneras-aluminio-air-fryer", "Flaneras de Aluminio y Vidrio en Air Fryer: Tiempos de Baño María en Seco", "flaneras aluminio vidrio air fryer"],
  ["se-puede-meter-papel-encerado-en-freidora", "Papel Encerado vs Papel Pergamino: Por Qué el Encerado Se Derrite y Humea", "papel encerado vs pergamino air fryer"],
  ["como-hacer-huevos-en-moldes-silicona-sin-pegarse", "Trucos para Desmoldar Huevos y Tortillas de Moldes de Silicona Sin Romperlos", "desmoldar huevos silicona air fryer"],
  ["pinzas-metalicas-vs-silicona-cuidado-cesta", "Por Qué las Pinzas Metálicas Rayan el Recubrimiento en Pocas Semanas", "pinzas metalicas rayan cesta air fryer"],
  ["como-organizar-accesorios-freidora-cocina-pequena", "Cómo Guardar y Organizar los Accesorios de tu Freidora en Cocinas Pequeñas", "organizar accesorios freidora cocina"],
  ["bandeja-deslizante-encimera-como-instalar", "Ventajas de las Bandejas Deslizantes para Sacar la Freidora de Bajo Muebles", "bandeja deslizante bajo muebles cocina"],
  ["se-puede-usar-hoja-platano-en-freidora-aire", "Uso de Hojas de Plátano y Maíz Como Envoltorio Natural en Freidora de Aire", "hoja platano freidora de aire"],
  ["como-elegir-tamano-papel-segun-litros-tabla", "Tabla de Medidas de Papel y Moldes (16 cm a 24 cm) Según Litros de tu Air Fryer", "tabla medidas papel moldes air fryer"],
  ["se-puede-meter-tupper-cristal-sin-tapa-air-fryer", "Cómo Recalentar Comida Directamente en Tupper de Cristal Borosilicato en Air Fryer", "meter tupper cristal freidora aire"],
  ["cuanto-ahorras-usando-molde-silicona-vs-papel", "Cálculo de Ahorro Anual: Molde Reutilizable de Silicona vs Papel Desechable", "ahorro molde silicona vs papel"],
  ["pfas-en-papel-pergamino-como-evitarlos", "Cómo Comprobar que tu Papel Pergamino Está Libre de PFAS y Siliconas Tóxicas", "papel pergamino libre de pfas"],
  ["uso-rejilla-enfriadora-despues-de-air-fryer", "Por Qué Dejar Reposar Frituras sobre Rejilla Evita que se Reblandezcan", "rejilla enfriadora mantener crujiente"],
  ["como-desinfectar-accesorios-silicona-hervido", "Cómo Desinfectar a Fondo Moldes y Tapetes de Silicona Sin Deformarlos", "desinfectar moldes silicona"],
  ["es-necesaria-bascula-digital-cocina-saludable", "Control de Raciones y Precisión en Air Fryer con Báscula Digital", "bascula cocina raciones air fryer"],
  ["cortador-patatas-grosor-ideal-air-fryer", "Qué Grosor de Bastón (8 mm vs 12 mm) Logra las Mejores Patatas en Air Fryer", "grosor patatas bastones air fryer"],
  ["como-proteger-pared-detras-de-freidora-aire", "Cómo Proteger Azulejos y Paredes Pintadas de la Salida de Vapor Trasera", "proteger pared salida vapor freidora"],
  ["se-puede-usar-olla-hierro-pequena-en-air-fryer", "Mini Cazuelas de Hierro Fundido en Freidora de Aire: Peso y Precauciones", "hierro fundido en freidora de aire"],
  ["como-hacer-pan-en-molde-metalico-air-fryer", "Moldes Metálicos Oscuros vs Claros: Cómo Ajustar Temperatura al Hornear", "moldes oscuros vs claros temperatura"],
  ["guantes-silicona-vs-tela-calor-humedo", "Manoplas de Silicona vs Guantes de Algodón para Manipular Rejillas Calientes", "guantes silicona vs tela cocina"],
  ["accesorios-imprescindibles-para-horno-freidora", "Accesorios Clave para Sacar Partido a un Horno Freidora de Aire de 12–25 L", "accesorios horno freidora aire"],
  ["accesorios-imprescindibles-para-doble-cesta", "Guía de Accesorios Especiales para Freidoras de Doble Cesta (Dual Zone)", "accesorios especiales doble cesta"],
  ["como-saber-si-cesta-repuesto-es-compatible", "Cómo Verificar Compatibilidad de Cestas y Rejillas de Repuesto por Modelo", "compatibilidad cestas repuesto freidora"],
  ["coladores-malla-fina-rebozados-air-fryer", "Utensilios Económicos que Mejoran tus Rebozados y Enharinados en Air Fryer", "utensilios rebozados air fryer"],
  ["tabla-temperaturas-internas-seguras-termometro", "Tabla de Temperaturas Internas Seguras (°C/°F) con Termómetro en Air Fryer", "temperaturas internas seguras carne termometro"],
  ["almacenaje-aceite-aove-en-spray-conservacion", "Cómo Conservar Aceite de Oliva en Pulverizador Sin que se Oxide ni Enrancie", "conservar aceite en pulverizador"],
];
for (const [slug, title, kw] of ACC_INFO) {
  addItem("accesorios", "informational", title, kw, slug);
}

// =========================================================================
// 5. COCCION SALUDABLE SIN TOXICOS (T: 110, I: 40)
// =========================================================================
const HEALTHY_COOK_T = [
  ["sartenes-ceramica-sin-pfas-induccion", "Mejores Sartenes de Cerámica Sin PFAS ni PFOA Aptas para Inducción", "mejores sartenes ceramica sin pfas induccion"],
  ["sartenes-acero-inoxidable-18-10-tricapa", "Mejores Sartenes de Acero Inoxidable 18/10 Tricapa Sin Recubrimientos", "mejores sartenes acero inoxidable tricapa"],
  ["sartenes-hierro-fundido-curadas-saludables", "Mejores Sartenes de Hierro Fundido Naturales Sin Tóxicos para Sellar", "mejores sartenes hierro fundido sin toxicos"],
  ["sartenes-hierro-mineral-carbono-francesas", "Mejores Sartenes de Hierro Mineral (Acero al Carbono) Antiatasco Natural", "mejores sartenes acero al carbono hierro mineral"],
  ["sartenes-titanio-sin-pfoa-larga-duracion", "Mejores Sartenes Reforzadas con Titanio Libres de PFOA y Plomo", "mejores sartenes titanio sin pfoa"],
  ["juegos-bateria-cocina-acero-inoxidable-sin-toxicos", "Mejores Baterías de Cocina en Acero Inoxidable 18/10 Libres de Tóxicos", "bateria cocina acero inoxidable sin toxicos"],
  ["juegos-sartenes-ceramica-greenpan-comparativa", "Mejores Sartenes GreenPan de Cerámica Thermolon: Análisis Sin PFAS", "sartenes greenpan ceramica analisis"],
  ["sartenes-caraway-ceramica-alternativas", "Alternativas Calidad-Precio a las Sartenes Cerámicas Caraway Sin PFAS", "alternativas sartenes caraway ceramica"],
  ["sartenes-bra-efficient-vs-prior-saludables", "Sartenes BRA Sin PFOA: Análisis de Gama Efficient, Prior y Acero Inox", "sartenes bra sin pfoa analisis"],
  ["sartenes-wmf-acero-inoxidable-cromargan", "Mejores Sartenes WMF de Acero Cromargan Sin Recubrimientos Sintéticos", "sartenes wmf acero inoxidable"],
  ["sartenes-de-buyer-mineral-b-hierro", "Sartenes De Buyer Mineral B de Hierro Natural: Análisis y Curado", "sartenes de buyer mineral b"],
  ["sartenes-le-creuset-hierro-esmaltado", "Sartenes y Cocottes Le Creuset de Hierro Esmaltado: Cocción Segura", "sartenes le creuset hierro esmaltado"],
  ["sartenes-lodge-hierro-fundido", "Sartenes Lodge de Hierro Fundido: Calidad-Precio y Durabilidad de por Vida", "sartenes lodge hierro fundido"],
  ["woks-acero-carbono-cocina-saludable", "Mejores Woks de Acero al Carbono y Hierro para Salteados con Poco Aceite", "mejores woks acero carbono sin toxicos"],
  ["planchas-asar-electricas-sin-humo-mesa", "Mejores Planchas Eléctricas de Asar Sin Humo y Libres de PFOA", "planchas asar electricas sin humo"],
  ["parrillas-electricas-ninja-woodfire-y-foodi-grill", "Ninja Foodi Grill & Air Fryer: Análisis de Parrilla Interior Sin Humo", "ninja foodi grill sin humo analisis"],
  ["parrillas-electricas-tefal-optigrill", "Tefal OptiGrill: Análisis de Parrilla Inteligente con Sensor de Grosor", "tefal optigrill analisis"],
  ["parrillas-electricas-cecotec-rockngrill", "Cecotec Rock'nGrill: Mejores Parrillas y Planchas Calidad-Precio", "cecotec rockngrill analisis"],
  ["parrillas-contacto-panini-ceramica-sin-toxicos", "Mejores Parrillas de Contacto y Grill Panini con Placas Cerámicas Sin PFAS", "parrilla contacto placas ceramica"],
  ["deshidratadores-alimentos-acero-inoxidable", "Mejores Deshidratadores de Alimentos con Bandejas de Acero Inoxidable", "deshidratador alimentos acero inoxidable"],
  ["deshidratadores-alimentos-silenciosos-frutas", "Mejores Deshidratadores de Frutas, Verduras y Snacks Saludables", "mejores deshidratadores frutas snacks"],
  ["deshidratadores-alimentos-cosori-analisis", "Deshidratador de Alimentos Cosori (6 Bandejas Acero): Análisis Completo", "deshidratador cosori acero analisis"],
  ["vaporeras-electricas-sin-bpa-acero-vidrio", "Mejores Vaporeras Eléctricas de Acero Inoxidable y Vidrio Sin BPA", "vaporera electrica acero inoxidable sin bpa"],
  ["vaporeras-bambu-y-acero-para-ollas", "Mejores Cestas Vaporeras de Acero Inoxidable y Bambú Natural", "cesta vaporera acero inoxidable bambu"],
  ["ollas-coccion-lenta-crock-pot-ceramica", "Mejores Ollas de Cocción Lenta (Crock-Pot) con Recipiente de Cerámica Natural", "ollas coccion lenta ceramica crockpot"],
  ["ollas-presion-electricas-cuba-acero-inoxidable", "Mejores Ollas a Presión Eléctricas con Cuba 100 % Acero Inoxidable", "olla presion electrica cuba acero inoxidable"],
  ["arrocera-electrica-cuba-acero-inoxidable-ceramica", "Mejores Arroceras Eléctricas Sin Teflón (Cuba de Acero Inox o Cerámica)", "arrocera sin teflon acero inoxidable ceramica"],
  ["tostadoras-acero-inoxidable-sin-plastico", "Mejores Tostadoras de Pan con Interior de Acero Inoxidable Sin Tóxicos", "tostadora acero inoxidable sin toxicos"],
  ["sandwicheras-placas-ceramica-sin-pfas", "Mejores Sandwicheras con Placas Cerámicas Extraíbles Libres de PFAS", "sandwichera ceramica sin pfas"],
  ["gofreras-ceramica-sin-teflon", "Mejores Gofreras Saludables con Recubrimiento Cerámico Sin PTFE/PFOA", "gofrera ceramica sin teflon"],
  ["hervidores-agua-vidrio-borosilicato-acero", "Mejores Hervidores de Agua de Vidrio y Acero Sin Plástico en Contacto con Agua", "hervidor agua vidrio sin plastico"],
  ["tuppers-vidrio-borosilicato-hermeticos-horno", "Mejores Tuppers de Vidrio Borosilicato Aptos para Horno y Air Fryer", "tuppers vidrio borosilicato horno"],
  ["tablas-cortar-madera-nogal-titanio-sin-microplasticos", "Mejores Tablas de Cortar de Madera Natural y Titanio Sin Microplásticos", "tablas cortar sin microplasticos madera"],
  ["utensilios-cocina-madera-olivo-y-silicona-platino", "Mejores Juegos de Utensilios de Cocina en Madera y Silicona Platino Sin BPA", "utensilios cocina sin toxicos madera silicona"],
  ["palomitero-aire-caliente-sin-aceite", "Mejores Palomiteros de Aire Caliente para Hacer Palomitas Sin Aceite", "palomitero aire caliente sin aceite"],
  ["mini-hornos-conveccion-acero-inoxidable", "Mejores Mini Hornos de Convección Libres de Recubrimientos Antiadherentes", "mini horno conveccion acero inoxidable"],
  ["robots-cocina-jarra-acero-inoxidable", "Mejores Robots de Cocina Saludables con Jarra de Acero Inoxidable", "robot cocina jarra acero inoxidable"],
  ["batidoras-vaso-vidrio-cremas-saludables", "Mejores Batidoras de Vaso de Vidrio Borosilicato Sin Plástico para Cremas", "batidora vaso vidrio sin plastico"],
  ["picadoras-alimentos-bol-vidrio-acero", "Mejores Picadoras de Alimentos con Bol de Vidrio para Verduras y Salsas", "picadora alimentos bol vidrio"],
  ["aceites-oliva-virgen-extra-spray-cocina-saludable", "Mejores Aceites de Oliva Virgen Extra y Aguacate para Cocinar a Alta Temperatura", "mejores aceites alta temperatura air fryer"],
  ["especias-sazonadores-sin-azucar-air-fryer", "Mejores Mezclas de Especias Naturales Sin Azúcar ni Glutamato para Air Fryer", "especias naturales sin azucar air fryer"],
  ["pan-rallado-panko-harina-almendra-rebozados", "Mejores Opciones para Rebozados Crujientes Saludables (Panko, Garbanzo, Almendra)", "panko harina almendra rebozado saludable"],
  ["ollas-vidrio-borosilicato-fuego-directo", "Mejores Ollas y Cazos de Vidrio Borosilicato Transparente Sin Metales Pesados", "ollas vidrio borosilicato cocina"],
  ["cazuelas-barro-esmaltado-sin-plomo", "Mejores Cazuelas de Barro y Cerámica Certificadas Sin Plomo ni Cadmio", "cazuelas barro sin plomo cadmio"],
  ["bandejas-horno-acero-inoxidable-sin-aluminio", "Mejores Bandejas de Horno de Acero Inoxidable 18/0 Sin Recubrimientos", "bandejas horno acero inoxidable"],
  ["moldes-horno-vidrio-borosilicato-reposteria", "Mejores Moldes de Vidrio Borosilicato para Hornear Sin Antiadherentes", "moldes horno vidrio borosilicato"],
  ["esterillas-horno-silicona-platino-reutilizables", "Mejores Esterillas de Silicona Platino de Horno para Asar Verduras Sin Aceite", "esterillas horno silicona platino"],
  ["escurridores-coladores-acero-inoxidable", "Mejores Coladores y Escurridores de Acero Inoxidable 304 (Sin Plástico Caliente)", "coladores acero inoxidable cocina"],
  ["sartenes-grill-hierro-fundido-sin-toxicos", "Mejores Sartenes Grill Estriadas de Hierro Fundido para Marcar Verduras y Carnes", "sarten grill hierro fundido"],
  ["planchas-induccion-hierro-fundido-reversibles", "Mejores Planchas de Hierro Fundido Reversibles para Inducción y Horno", "plancha hierro fundido induccion"],
];
for (const [slug, title, kw] of HEALTHY_COOK_T) {
  addItem("coccion-saludable", "transactional", title, kw, slug);
}

// Expand coccion-saludable transactional to 110 with specific cookware sizes, comparisons & non-toxic appliance guides
const EXTRA_HC_T = [
  ["sartenes-ceramica-20-cm-sin-pfas", "Mejores Sartenes de Cerámica de 20 cm Sin PFAS para Tortillas y Huevos", "sarten ceramica 20 cm sin pfas"],
  ["sartenes-ceramica-24-cm-sin-pfas", "Mejores Sartenes de Cerámica de 24 cm Sin PFAS de Uso Diario", "sarten ceramica 24 cm sin pfas"],
  ["sartenes-ceramica-28-cm-sin-pfas", "Mejores Sartenes de Cerámica Grandes de 28 cm Sin PFAS Familiares", "sarten ceramica 28 cm sin pfas"],
  ["sartenes-acero-inoxidable-24-cm", "Mejores Sartenes de Acero Inoxidable de 24 cm con Fondo Difusor Grueso", "sarten acero inoxidable 24 cm"],
  ["sartenes-acero-inoxidable-28-cm", "Mejores Sartenes de Acero Inoxidable de 28 cm para Salteados y Carnes", "sarten acero inoxidable 28 cm"],
  ["sartenes-hierro-fundido-26-cm", "Mejores Sartenes de Hierro Fundido de 26 cm Aptas para Horno e Inducción", "sarten hierro fundido 26 cm"],
  ["sartenes-ceramica-vs-acero-inoxidable-mejores", "Cerámica vs Acero Inoxidable: Mejores Modelos Según tu Tipo de Cocina", "sartenes ceramica vs acero inoxidable modelos"],
  ["sartenes-sin-toxicos-vitroceramica", "Mejores Sartenes Sin Tóxicos para Vitrocerámica Radiante", "sartenes sin toxicos vitroceramica"],
  ["sartenes-sin-toxicos-cocina-gas", "Mejores Sartenes Sin Tóxicos para Cocina de Gas (Fuego Vivo)", "sartenes sin toxicos cocina gas"],
  ["sartenes-aptas-para-horno-mango-desmontable", "Mejores Sartenes Sin PFAS con Mango Desmontable Aptas para Horno", "sartenes mango desmontable sin pfas"],
  ["sartenes-hondas-guisar-ceramica-sin-toxicos", "Mejores Sartenes Hondas (Sauté) de Cerámica y Acero Sin Tóxicos", "sarten honda ceramica sin toxicos"],
  ["creperas-hierro-y-ceramica-sin-teflon", "Mejores Creperas de Hierro Natural y Cerámica Sin Teflón", "crepera hierro ceramica sin teflon"],
  ["parrillas-sin-humo-para-apartamentos-pequenos", "Mejores Parrillas Eléctricas Sin Humo Compactas para Pisos y Balcones", "parrilla sin humo apartamento pequeno"],
  ["parrillas-sin-humo-con-bandeja-de-agua", "Mejores Parrillas Eléctricas con Bandeja de Agua Antigrasa y Sin Humo", "parrilla electrica bandeja agua sin humo"],
  ["parrillas-sin-humo-con-tapa-vidrio", "Mejores Planchas y Parrillas Eléctricas con Tapa de Vidrio sin Salpicaduras", "parrilla electrica tapa vidrio"],
  ["parrillas-electricas-temperatura-regulable-250c", "Mejores Parrillas Eléctricas de Alta Potencia (2200–2500 W) para Sellar Carne", "parrilla electrica 2200w sellar carne"],
  ["parrillas-electricas-placas-extraibles-lavavajillas", "Mejores Parrillas Sin Humo con Placas Extraíbles Aptas para Lavavajillas", "parrilla electrica placas extraibles lavavajillas"],
  ["deshidratadores-6-bandejas-acero-inox", "Mejores Deshidratadores de 6 Bandejas de Acero con Control Digital", "deshidratador 6 bandejas acero"],
  ["deshidratadores-10-bandejas-gran-capacidad", "Mejores Deshidratadores de 10 Bandejas para Batch Cooking y Snacks", "deshidratador 10 bandejas acero"],
  ["deshidratadores-compactos-sin-bpa", "Mejores Deshidratadores Compactos Libres de BPA para Cocinas Pequeñas", "deshidratador compacto sin bpa"],
  ["deshidratadores-para-carne-seca-jerky", "Mejores Deshidratadores con Temperatura Real de 70–75 °C para Beef Jerky", "deshidratador para carne seca jerky"],
  ["deshidratadores-para-frutas-y-setas", "Mejores Deshidratadores de Flujo Horizontal para Frutas, Setas y Hierbas", "deshidratador flujo horizontal frutas"],
  ["vaporeras-electricas-3-niveles-acero", "Mejores Vaporeras Eléctricas de 3 Niveles en Acero Inoxidable", "vaporera electrica 3 niveles acero"],
  ["vaporeras-microondas-silicona-platino-lekue", "Mejores Estuches de Vapor en Silicona Platino (Tipo Lékué) Sin BPA", "estuche vapor silicona platino lekue"],
  ["ollas-vapor-acero-inoxidable-induccion", "Mejores Ollas Vaporeras de Acero Inoxidable 18/10 para Inducción", "olla vaporera acero inoxidable induccion"],
  ["sartenes-saludables-baratas-menos-35-euros", "Mejores Sartenes Libres de PFAS y PFOA por Menos de 35 €", "sartenes sin pfas baratas menos 35"],
  ["sartenes-saludables-gama-alta-para-toda-la-vida", "Mejores Sartenes Sin Recubrimiento Sintético que Duran Toda la Vida", "sartenes duran toda la vida sin toxicos"],
  ["sartenes-saludables-para-tortitas-y-huevos-sin-pegarse", "Mejores Sartenes Sin Teflón donde No Se Pegan los Huevos ni las Tortitas", "sarten sin teflon huevos sin pegarse"],
  ["cazos-acero-inoxidable-sin-toxicos-salsas", "Mejores Cazos de Acero Inoxidable con Fondo Tricapa para Salsas y Caldos", "cazos acero inoxidable tricapa"],
  ["boles-mezcla-acero-inoxidable-con-tapa", "Mejores Boles de Acero Inoxidable y Vidrio para Marinar Antes de la Air Fryer", "boles acero inoxidable marinar"],
  ["jarras-filtradoras-vidrio-agua-cocina", "Mejores Jarras Filtradoras de Vidrio Sin Microplásticos para Cocinar", "jarra filtradora vidrio cocina"],
  ["molinillos-especias-ceramica-acero", "Mejores Molinillos de Pimienta y Especias con Mecanismo Cerámico Sin Plástico", "molinillo especias ceramica acero"],
  ["dispensadores-aceite-vidrio-antigoteo", "Mejores Aceiteras de Vidrio Oscuro Antigoteo para Conservar Polifenoles", "aceitera vidrio oscuro antigoteo"],
  ["termos-alimentos-acero-inoxidable-batch-cooking", "Mejores Termos de Comida en Acero Inoxidable 304 para Llevar tus Platos", "termo comida acero inoxidable"],
  ["planchas-asar-ceramica-natural-sin-ptfe", "Mejores Planchas de Asar de Cerámica Natural Libres de PTFE", "plancha asar ceramica sin ptfe"],
  ["parrillas-horno-multifuncion-sin-humo", "Mejores Parrillas Multifunción con Modo Air Fry, Grill y Horno", "parrilla multifuncion air fry grill"],
  ["ninja-foodi-max-grill-ag551eu-analisis", "Ninja Foodi MAX Health Grill & Air Fryer AG551EU: Análisis con Sonda", "ninja foodi max grill ag551eu"],
  ["ninja-foodi-grill-ag301eu-analisis", "Ninja Foodi Health Grill AG301EU: Comparativa Frente al Modelo MAX", "ninja foodi grill ag301eu"],
  ["cecotec-rockngrill-2000-smart-analisis", "Cecotec Rock'nGrill 2000 Smart: Análisis con Sensor de Punto de Carne", "cecotec rockngrill 2000 smart"],
  ["greenpan-barcelona-pro-vs-mayflower", "GreenPan Barcelona Pro vs Mayflower: Comparativa de Sartenes Cerámicas", "greenpan barcelona vs mayflower"],
  ["wmf-profi-vs-fissler-steelux-acero", "WMF Profi vs Fissler Original-Profi: Mejores Sartenes de Acero Inox", "wmf profi vs fissler acero"],
  ["de-buyer-mineral-b-vs-lodge-hierro", "De Buyer Mineral B (Acero Carbono) vs Lodge (Hierro Fundido): Comparativa", "de buyer vs lodge hierro"],
  ["tefal-optigrill-elite-vs-ninja-foodi-grill", "Tefal OptiGrill Elite vs Ninja Foodi Grill: ¿Cuál Sella Mejor Sin Humo?", "tefal optigrill vs ninja foodi grill"],
  ["cosori-deshidratador-vs-biosec-domus", "Deshidratador Cosori vs Biosec: Comparativa de Flujo Horizontal", "deshidratador cosori vs biosec"],
  ["sartenes-saludables-amazon-espana", "Mejores Sartenes Sin Tóxicos (PFAS-Free) Más Vendidas en Amazon España", "mejores sartenes sin toxicos amazon espana"],
  ["sartenes-saludables-amazon-usa", "Mejores Sartenes Libres de PFAS Más Vendidas en Amazon USA en Español", "mejores sartenes sin pfas amazon usa"],
  ["ollas-barro-aptas-induccion-sin-toxicos", "Mejores Cazuelas de Cerámica y Barro Aptas para Inducción Sin Tóxicos", "cazuelas barro induccion sin toxicos"],
  ["sartenes-esmaltadas-acero-vitrificado-saludables", "Mejores Sartenes de Acero Vitrificado Esmaltado Libres de PFAS", "sartenes acero vitrificado sin pfas"],
  ["morteros-granito-piedra-especias-naturales", "Mejores Morteros de Granito para Adobos y Marinados Saludables", "mortero granito adobos cocina"],
  ["prensas-ajo-acero-inoxidable-facil-limpieza", "Mejores Prensas de Ajo y Ralladores de Acero Inoxidable para Adobos Air Fryer", "prensa ajo acero inoxidable"],
  ["botellas-spray-vinagre-y-limon-vidrio", "Mejores Pulverizadores de Vidrio para Vinagre, Limón y Aderezos Ligeros", "pulverizador vidrio vinagre limon"],
  ["bandejas-enfriamiento-acero-inoxidable-horno", "Mejores Rejillas de Enfriamiento y Horneado en Acero Inoxidable 304", "rejilla enfriamiento acero inoxidable"],
  ["cortadores-verduras-espiralizador-saludable", "Mejores Espiralizadores y Mandolinas de Acero para Verduras Crujientes", "espiralizador mandolina verduras"],
  ["frascos-vidrio-especias-organizador-cocina", "Mejores Botes de Vidrio Herméticos para Especias y Condimentos de Air Fryer", "botes vidrio especias hermeticos"],
  ["ollas-coccion-lenta-programables-sin-plomo", "Mejores Ollas de Cocción Lenta Programables con Cerámica Certificada", "olla coccion lenta programable ceramica"],
  ["set-cuchillos-acero-cortes-uniformes", "Mejores Cuchillos de Chef para Cortes Uniformes en Freidora de Aire", "cuchillos chef cortes uniformes"],
  ["planchas-cocina-hierro-sin-antiadherente", "Mejores Planchas Lisas de Hierro Natural Sin Antiadherente Sintético", "plancha hierro sin antiadherente"],
  ["parrillas-sin-humo-para-pescado-y-marisco", "Mejores Planchas y Parrillas Sin Humo para Pescado y Marisco en Casa", "parrilla sin humo pescado marisco"],
];
for (const [slug, title, kw] of EXTRA_HC_T) {
  addItem("coccion-saludable", "transactional", title, kw, slug);
}

// Informational in coccion-saludable (40)
const HC_INFO = [
  ["como-curar-sarten-acero-inoxidable-efecto-leidenfrost", "Cómo Cocinar en Sartén de Acero Inoxidable Sin que se Pegue (Efecto Leidenfrost)", "efecto leidenfrost sarten acero inoxidable"],
  ["como-curar-sarten-hierro-fundido-paso-a-paso", "Cómo Curar y Mantener una Sartén de Hierro Fundido para Toda la Vida", "como curar sarten hierro fundido"],
  ["como-curar-sarten-acero-al-carbono-hierro-mineral", "Guía de Curado de Sartenes de Hierro Mineral (Acero al Carbono)", "como curar sarten hierro mineral"],
  ["diferencia-ptfe-pfoa-pfas-utensilios-cocina", "PTFE, PFOA y PFAS en Utensilios de Cocina: Qué Significa Cada Sigla", "diferencia ptfe pfoa pfas cocina"],
  ["cuanto-dura-sarten-ceramica-como-cuidarla", "Cuánto Dura Realmente una Sartén Cerámica y 6 Reglas para No Arruinarla", "cuanto dura sarten ceramica cuidados"],
  ["acero-inoxidable-vs-hierro-fundido-vs-ceramica", "Acero Inoxidable vs Hierro Fundido vs Cerámica: Tabla de Salud y Uso", "acero inoxidable vs hierro fundido vs ceramica"],
  ["sartenes-rayadas-teflon-cuando-tirarlas", "¿Es Peligroso Cocinar en una Sartén de Teflón Rayada? Evidencia Actual", "peligro sarten teflon rayada"],
  ["temperatura-degradacion-teflon-humos-toxicos", "A Qué Temperatura Se Degrada el PTFE y Cómo Evitar Sobrecalentamiento", "temperatura degradacion ptfe teflon"],
  ["aluminio-en-cocina-cuando-evitarlo-alimentos-acidos", "Aluminio en la Cocina: Por Qué Evitarlo con Tomate, Limón y Vinagre", "aluminio alimentos acidos cocina"],
  ["cobre-y-laton-seguridad-alimentaria-cocina", "Utensilios de Cobre Revestido vs Acero: Seguridad y Mantenimiento", "cobre seguridad alimentaria cocina"],
  ["como-reducir-acrilamida-al-cocinar-papas-y-pan", "Cómo Reducir la Acrilamida al Mínimo en Papas, Pan y Rebozados (Guía EFSA)", "como reducir acrilamida al cocinar"],
  ["reaccion-de-maillard-sin-freir-en-aceite", "La Ciencia de la Reacción de Maillard en Air Fryer y Plancha Saludable", "reaccion de maillard freidora de aire"],
  ["aminas-heterociclicas-como-evitar-carnes-quemadas", "Cómo Asar Carnes a la Parrilla o Air Fryer Evitando Compuestos Carbonizados", "evitar aminas heterociclicas carne asada"],
  ["microplasticos-tablas-cortar-plastico-vs-madera", "Tablas de Cortar de Plástico vs Madera y Titanio: Microplásticos e Higiene", "microplasticos tablas cortar plastico madera"],
  ["silicona-platino-vs-silicona-peroxido-diferencias", "Silicona Platino vs Silicona de Peróxido: Diferencia en Seguridad Térmica", "silicona platino vs peroxido"],
  ["bpa-bps-bpf-en-utensilios-de-cocina-como-evitar", "Más Allá del «Libre de BPA»: Qué Son el BPS y BPF en Plásticos de Cocina", "bpa bps bpf utensilios cocina"],
  ["por-que-salen-humos-en-parrilla-electrica", "Cómo Funcionan las Parrillas Sin Humo y Qué Aceite Usar para Cero Humo", "como funcionan parrillas sin humo"],
  ["vapor-vs-hervido-vs-air-fryer-retencion-nutrientes", "Vapor vs Hervido vs Freidora de Aire: Qué Método Retiene Más Vitaminas", "vapor vs hervido vs air fryer nutrientes"],
  ["deshidratar-alimentos-conserva-nutrientes", "¿Conservan sus Nutrientes las Frutas y Verduras Deshidratadas en Casa?", "deshidratar alimentos nutrientes"],
  ["punto-de-humo-aceites-vegetales-tabla-completa", "Tabla Completa de Puntos de Humo de Aceites: Oliva, Aguacate, Coco, Girasol", "tabla punto de humo aceites cocina"],
  ["aceite-de-oliva-virgen-extra-a-alta-temperatura-mito", "¿Se Puede Cocinar con Aceite de Oliva Virgen Extra a 200 °C? Ciencia Real", "aceite oliva virgen extra 200 grados"],
  ["aceite-de-aguacate-vs-aceite-de-oliva-air-fryer", "Aceite de Aguacate vs Aceite de Oliva en Freidora de Aire y Plancha", "aceite aguacate vs aceite oliva air fryer"],
  ["aceite-de-coco-en-cocina-saludable-cuando-usarlo", "Cuándo Usar Aceite de Coco en Repostería y Air Fryer (y Cuándo Evitarlo)", "aceite de coco freidora de aire"],
  ["grasas-trans-y-oxidacion-reutilizar-aceite", "Por Qué Reutilizar Aceite de Fritura Genera Compuestos Oxidados y Cómo Evitarlo", "peligro reutilizar aceite fritura"],
  ["como-hacer-rebozados-crujientes-sin-harina-refinada", "Alternativas Saludables al Rebozado Tradicional: Garbanzo, Avena, Almendra y Maíz", "rebozados saludables sin harina refinada"],
  ["como-sellar-carne-en-sarten-acero-sin-aceite", "Técnica para Sellar Pollo y Pescado en Acero Inoxidable con Mínima Grasa", "sellar carne acero inoxidable poco aceite"],
  ["como-recuperar-sarten-acero-quemada-manchada", "Cómo Quitar Manchas Arcoíris y Quemados de Sartenes de Acero Inoxidable", "quitar manchas sarten acero inoxidable"],
  ["como-quitar-oxido-sarten-hierro-fundido", "Cómo Eliminar el Óxido de una Sartén de Hierro Fundido y Volver a Curarla", "quitar oxido sarten hierro fundido"],
  ["barro-y-ceramica-artesanal-test-plomo", "Cómo Asegurar que tus Cazuelas de Barro y Cerámica No Contienen Plomo", "cazuelas barro sin plomo seguridad"],
  ["vidrio-borosilicato-vs-vidrio-sodocalcico-horno", "Vidrio Borosilicato vs Vidrio Común: Por Qué Uno Aguanta el Choque Térmico", "vidrio borosilicato vs vidrio comun horno"],
  ["acero-inoxidable-18-10-vs-18-0-diferencias", "Acero Inoxidable 18/10 (304) vs 18/0 (430): Níquel, Inducción y Calidad", "acero inoxidable 18 10 vs 18 0"],
  ["coccion-lenta-beneficios-digestibilidad-caldos", "Beneficios de la Cocción Lenta a Baja Temperatura en Guisos y Proteínas", "beneficios coccion lenta salud"],
  ["como-eliminar-utensilios-toxicos-cocina-paso-a-paso", "Checklist para Renovar tu Cocina hacia Materiales Libres de PFAS Sin Gastar de Más", "renovar cocina libre de toxicos"],
  ["parrilla-electrica-vs-freidora-de-aire", "Parrilla Eléctrica Sin Humo vs Freidora de Aire: ¿Cuál Completa Mejor tu Cocina?", "parrilla electrica vs freidora de aire"],
  ["palomitas-en-aire-caliente-vs-microondas-bolsa", "Palomitas en Aire Caliente vs Bolsas de Microondas: PFAS y Calorías Reales", "palomitas aire caliente vs microondas pfas"],
  ["como-preparar-snacks-saludables-deshidratador", "Guía de Chips de Fruta y Verdura Crujientes en Deshidratador Sin Azúcar Añadido", "chips fruta deshidratador sin azucar"],
  ["importancia-espesor-base-sartenes-saludables", "Por Qué el Grosor del Fondo Difusor Evita Puntos Calientes y Humo", "fondo difusor grosor sartenes"],
  ["cocinar-con-poco-aceite-absorcion-vitaminas", "Por Qué Usar 1 Cucharadita de AOVE Mejora la Absorción de Vitaminas Liposolubles", "aceite oliva absorcion vitaminas verduras"],
  ["como-elegir-especias-puras-sin-aditivos", "Cómo Leer Etiquetas de Sazonadores para Evitar Azúcares y Antiaglomerantes", "etiquetas especias sin aditivos"],
  ["beneficios-batch-cooking-saludable-en-vidrio", "Batch Cooking Saludable en Recipientes de Vidrio: Seguridad de 4 Días en Nevera", "batch cooking recipientes vidrio seguridad"],
];
for (const [slug, title, kw] of HC_INFO) {
  addItem("coccion-saludable", "informational", title, kw, slug);
}

// =========================================================================
// 6. GUIAS, TIEMPOS Y SALUD (T: 20, I: 260)
// =========================================================================
const GUIAS_T = [
  ["mejores-tablas-magneticas-tiempos-air-fryer", "Mejores Tablas Magnéticas de Tiempos de Cocción en Español para Air Fryer", "tabla magnetica tiempos air fryer espanol"],
  ["mejores-libros-guia-principiantes-air-fryer", "Mejores Libros y Guías Ilustradas para Principiantes en Freidora de Aire", "libros principiantes freidora de aire"],
  ["mejores-temporizadores-digitales-cocina-magneticos", "Mejores Temporizadores Digitales Magnéticos para Controlar Volteos", "temporizador digital cocina magnetico"],
  ["mejores-medidores-consumo-electrico-enchufe", "Mejores Medidores de Consumo Eléctrico (kWh) para Controlar tu Air Fryer", "medidor consumo electrico enchufe kwh"],
  ["mejores-termometros-infrarrojos-superficie-cocina", "Mejores Termómetros Infrarrojos Láser para Medir la Temperatura Real de la Cesta", "termometro infrarrojo cocina cesta"],
  ["mejores-biberones-dosificadores-aceite-medido", "Mejores Dosificadores de Aceite con Medidor de Mililitros para Dieta", "dosificador aceite medidor mililitros"],
  ["mejores-jarras-medidoras-vidrio-borosilicato", "Mejores Jarras Medidoras de Vidrio Resistentes al Calor para Recetas", "jarra medidora vidrio cocina"],
  ["mejores-cucharas-medidoras-acero-inoxidable", "Mejores Cucharas Medidoras de Acero Inoxidable para Especias y Adobos", "cucharas medidoras acero inoxidable"],
  ["mejores-marinadores-rapidos-al-vacio", "Mejores Recipientes Marinadores al Vacío para Carnes Jugosas en Air Fryer", "marinador al vacio cocina"],
  ["mejores-envasadoras-al-vacio-congelados-air-fryer", "Mejores Envasadoras al Vacío para Congelar Raciones Listas para Air Fryer", "envasadora al vacio raciones air fryer"],
  ["mejores-bolsas-silicona-reutilizables-marinar", "Mejores Bolsas de Silicona Reutilizables Sin BPA para Marinar y Congelar", "bolsas silicona reutilizables marinar"],
  ["mejores-protectores-enchufe-sobretension-cocina", "Mejores Protectores de Sobretensión para Electrodomésticos de Alta Potencia", "protector sobretension electrodomesticos cocina"],
  ["mejores-campanas-extractoras-portatiles-encimera", "Mejores Extractores de Humo Portátiles de Encimera para Air Fryer y Grill", "extractor humo portatil encimera"],
  ["mejores-sartenes-aire-pequenas-para-salsas", "Mejores Cazos Pequeños para Salsas Saludables que Acompañan tu Air Fryer", "cazos pequenos salsas saludables"],
  ["mejores-aceites-aguacate-prensado-en-frio", "Mejores Aceites de Aguacate Prensados en Frío (Punto de Humo 270 °C)", "mejor aceite aguacate prensado en frio"],
  ["mejores-papel-absorbente-reutilizable-bambu", "Mejores Paños de Bambú y Algodón para Secar Alimentos Antes de la Air Fryer", "panos bambu secar alimentos"],
  ["mejores-estantes-soporte-microondas-air-fryer", "Mejores Estantes Metálicos Organizadores para Encimera de Freidora de Aire", "estante organizador encimera air fryer"],
  ["mejores-moldes-hielo-porciones-salsas-caldo", "Mejores Cubiteras de Silicona para Congelar Salsas y Porciones para Air Fryer", "cubiteras silicona congelar salsas"],
  ["mejores-cuadernos-recetas-personalizados-cocina", "Mejores Cuadernos de Recetas para Anotar tus Tiempos Exactos de Air Fryer", "cuaderno recetas tiempos air fryer"],
  ["mejores-baterias-especias-giratorias-encimera", "Mejores Especieros Giratorios de Vidrio para Tener tus Condimentos a Mano", "especiero giratorio vidrio cocina"],
];
for (const [slug, title, kw] of GUIAS_T) {
  addItem("guias-y-tiempos", "transactional", title, kw, slug);
}

// 260 distinct Informational guides in guias-y-tiempos:
// A) Exact cooking time & temperature tables by SPECIFIC food cut / ingredient (160 distinct foods — 0 overlap with recetas!)
const TIME_TEMP_FOODS = [
  ["pechuga-de-pollo-entera", "Pechuga de Pollo Entera", "185 °C (365 °F)", "16–20 min", "74 °C internos"],
  ["muslos-de-pollo-con-hueso", "Muslos y Contramuslos de Pollo con Hueso", "190 °C (375 °F)", "22–26 min", "75–80 °C internos"],
  ["alitas-de-pollo-frescas", "Alitas de Pollo Frescas", "200 °C (390 °F)", "20–24 min", "volteo min 12"],
  ["pollo-entero-1-5-kg", "Pollo Entero de 1.5 kg", "180 °C (355 °F)", "50–60 min", "pechuga abajo 35 min"],
  ["solomillo-de-cerdo", "Solomillo de Cerdo Entero", "190 °C (375 °F)", "18–22 min", "63–65 °C internos"],
  ["chuletas-de-cerdo", "Chuletas de Cerdo con o sin Hueso", "195 °C (385 °F)", "12–15 min", "reposo 3 min"],
  ["costillas-de-cerdo", "Costillas de Cerdo (Spareribs)", "175 °C (345 °F)", "28–35 min", "glasear últimos 5 min"],
  ["lomo-de-cerdo-en-filetes", "Filetes de Lomo de Cerdo", "195 °C (385 °F)", "8–10 min", "no sobrecocer"],
  ["panceta-torreznos", "Panceta y Torreznos Crujientes", "200 °C (390 °F)", "18–22 min", "piel seca y pinchada"],
  ["filete-de-ternera-entrecot", "Entrecot y Filete de Ternera", "200 °C (390 °F)", "8–12 min", "55–60 °C al punto"],
  ["hamburguesas-frescas-carne", "Hamburguesas de Carne Fresca", "190 °C (375 °F)", "10–13 min", "71 °C carne picada"],
  ["hamburguesas-congeladas", "Hamburguesas Congeladas", "190 °C (375 °F)", "14–16 min", "sin descongelar"],
  ["albondigas-caseras", "Albóndigas Caseras y Congeladas", "190 °C (375 °F)", "12–15 min", "agitar min 7"],
  ["salchichas-frescas-y-frankfurt", "Salchichas Frescas y Tipo Frankfurt", "185 °C (365 °F)", "8–12 min", "pinchar ligeramente"],
  ["chorizo-fresco-y-criollo", "Chorizo Fresco y Criollo", "190 °C (375 °F)", "12–15 min", "drenar grasa bajo rejilla"],
  ["morcilla-de-arroz-y-cebolla", "Morcilla de Arroz y Cebolla", "180 °C (355 °F)", "9–12 min", "sin pinchar en exceso"],
  ["chuletillas-de-cordero", "Chuletillas de Cordero", "200 °C (390 °F)", "9–12 min", "volteo min 6"],
  ["pavo-pechuga-filetes", "Filetes de Pechuga de Pavo", "185 °C (365 °F)", "10–13 min", "marinado ligero"],
  ["lomo-de-salmon-fresco", "Lomos de Salmón Fresco", "190 °C (375 °F)", "9–12 min", "piel hacia abajo"],
  ["salmon-congelado", "Salmón Congelado Sin Descongelar", "190 °C (375 °F)", "14–17 min", "63 °C internos"],
  ["merluza-fresca-y-congelada", "Lomos de Merluza Fresca y Congelada", "185 °C (365 °F)", "10–14 min", "papel perforado"],
  ["bacalao-al-punto", "Lomos de Bacalao Fresco o Desalado", "185 °C (365 °F)", "10–13 min", "aceite y ajo"],
  ["dorada-entera", "Dorada Entera Limpia", "190 °C (375 °F)", "16–20 min", "cortes en el lomo"],
  ["lubina-entera-o-filetes", "Lubina Entera o en Filetes", "190 °C (375 °F)", "14–18 min", "rodajas de limón"],
  ["atun-fresco-en-tacos", "Atún Fresco a la Plancha en Air Fryer", "200 °C (390 °F)", "5–7 min", "centro rosado"],
  ["trucha-entera", "Trucha Entera Rellena de Hierbas", "190 °C (375 °F)", "13–16 min", "piel crujiente"],
  ["tilapia-en-filetes", "Filetes de Tilapia", "190 °C (375 °F)", "8–11 min", "sazonar ambos lados"],
  ["sardinas-y-boquerones", "Sardinas y Boquerones Frescos", "195 °C (385 °F)", "7–10 min", "menos olor que sartén"],
  ["gambas-y-langostinos", "Gambas y Langostinos Pelados o Enteros", "190 °C (375 °F)", "5–8 min", "agitar min 4"],
  ["pulpo-cocido-a-la-brasa", "Patas de Pulpo Cocido Crujientes", "200 °C (390 °F)", "8–10 min", "pimentón y AOVE"],
  ["sepia-y-calamares-plancha", "Sepia y Calamares a la Plancha", "195 °C (385 °F)", "7–9 min", "secar muy bien"],
  ["mejillones-al-vapor-air-fryer", "Mejillones Frescos", "190 °C (375 °F)", "6–8 min", "retirar al abrirse"],
  ["vieiras-y-zamburinas", "Vieiras y Zamburiñas Gratinadas", "190 °C (375 °F)", "6–8 min", "mantequilla o AOVE"],
  ["huevos-duros-y-pasados-por-agua", "Huevos Duros, Mollet y Pasados por Agua (Sin Agua)", "130 °C (265 °F)", "9–15 min", "baño agua fría al sacar"],
  ["huevo-frito-molde-silicona", "Huevo Frito o al Plato", "175 °C (345 °F)", "5–7 min", "en molde engrasado"],
  ["tofu-firme-crujiente", "Tofu Firme Extra Crujiente", "195 °C (385 °F)", "14–17 min", "prensar 15 min antes"],
  ["tempeh-marinado", "Tempeh Marinado en Tiras", "190 °C (375 °F)", "10–13 min", "salsa de soja/especias"],
  ["seitan-dorado", "Seitán en Filetes o Dados", "190 °C (375 °F)", "9–12 min", "evitar resecar"],
  ["garbanzos-crujientes-snack", "Garbanzos Cocidos Crujientes", "190 °C (375 °F)", "14–18 min", "secar bien y agitar"],
  ["edamame-tostado", "Edamame en Vaina o Pelado", "190 °C (375 °F)", "8–10 min", "sal en escamas"],
  ["boniato-camote-entero-y-bastones", "Boniato o Camote Entero y en Bastones", "195 °C (385 °F)", "16–45 min", "según corte"],
  ["patata-entera-asada", "Patata Entera Asada con Piel", "200 °C (390 °F)", "38–48 min", "pinchar con tenedor"],
  ["patatas-gajo-deluxe", "Patatas Gajo (Deluxe) con Especias", "195 °C (385 °F)", "18–22 min", "remojo 20 min"],
  ["brocoli-fresco-y-congelado", "Brócoli Fresco y Congelado", "185 °C (365 °F)", "8–12 min", "2 cdas agua bajo rejilla"],
  ["coliflor-floretes", "Floretes de Coliflor Asados", "190 °C (375 °F)", "13–16 min", "agitar min 7"],
  ["calabacin-en-rodajas", "Calabacín en Rodajas y Bastones", "195 °C (385 °F)", "10–13 min", "sin sal hasta el final"],
  ["pimientos-rojos-y-verdes-asados", "Pimientos Asados Enteros o en Tiras", "195 °C (385 °F)", "12–22 min", "piel fácil de pelar"],
  ["pimientos-de-padron", "Pimientos de Padrón", "195 °C (385 °F)", "7–9 min", "sal gruesa al servir"],
  ["esparragos-trigueros", "Espárragos Trigueros Verdes", "190 °C (375 °F)", "7–9 min", "desechar tallo duro"],
  ["champinones-y-setas", "Champiñones Enteros, Laminados y Rellenos", "190 °C (375 °F)", "9–13 min", "no lavar bajo chorro"],
  ["coles-de-bruselas", "Coles de Bruselas Crujientes", "190 °C (375 °F)", "13–16 min", "cortadas por la mitad"],
  ["judias-verdes-frescas", "Judías Verdes Salteadas", "190 °C (375 °F)", "9–11 min", "agitar min 5"],
  ["calabaza-en-dados-y-mitades", "Calabaza Butternut en Dados y Mitades", "190 °C (375 °F)", "16–30 min", "caramelizado natural"],
  ["tomates-cherry-asados", "Tomates Cherry Asados y Confitados", "180 °C (355 °F)", "8–12 min", "en molde de silicona"],
  ["cebolla-asada-y-caramelizada", "Cebolla en Aros, Gajos y Caramelizada", "180 °C (355 °F)", "12–20 min", "remover cada 5 min"],
  ["ajo-asado-cabeza-entera", "Cabeza de Ajo Asada Entera", "180 °C (355 °F)", "22–26 min", "envuelta en papel horno"],
  ["alcachofas-frescas-y-en-conserva", "Alcachofas Crujientes en Cuartos", "190 °C (375 °F)", "13–16 min", "limón anti-oxidación"],
  ["mazorca-de-maiz-elote", "Mazorca de Maíz (Elote)", "195 °C (385 °F)", "12–15 min", "girar a mitad"],
  ["remolacha-entera-asada", "Remolacha Entera Asada", "195 °C (385 °F)", "35–45 min", "en papel pergamino"],
  ["nabos-y-chirivias", "Nabos y Chirivías Asados", "195 °C (385 °F)", "14–18 min", "bastones uniformes"],
  ["kale-chips-col-rizada", "Hojas de Kale (Col Rizada) en Chips", "150 °C (300 °F)", "5–7 min", "baja temperatura + rejilla encima"],
  ["espinacas-y-acelgas", "Espinacas y Acelgas Salteadas", "160 °C (320 °F)", "4–6 min", "usar molde y peso ligero"],
  ["aguacate-caliente-relleno", "Aguacate Relleno al Horno de Aire", "180 °C (355 °F)", "8–10 min", "aguacate firme"],
  ["manzana-asada-entera", "Manzana Asada Entera con Canela", "180 °C (355 °F)", "18–22 min", "descorazonada"],
  ["pera-asada", "Peras Asadas en Mitades", "180 °C (355 °F)", "14–18 min", "toque de vainilla"],
  ["pina-caramelizada", "Rodajas de Piña Caramelizada", "190 °C (375 °F)", "10–12 min", "canela opcional"],
  ["platano-maduro-asado", "Plátano Macho Maduro Asado", "190 °C (375 °F)", "12–15 min", "voltear min 7"],
  ["melocoton-y-nectarina-asados", "Melocotones y Nectarinas Asados", "185 °C (365 °F)", "9–11 min", "cara cortada arriba"],
  ["castanas-asadas", "Castañas Asadas Perfectas", "200 °C (390 °F)", "14–18 min", "corte en cruz + remojo 15 min"],
  ["nueces-almendras-frutos-secos", "Almendras, Nueces y Anacardos Tostados", "160 °C (320 °F)", "6–9 min", "agitar cada 2 min"],
  ["semillas-calabaza-pipas", "Semillas de Calabaza Tostadas", "165 °C (330 °F)", "8–11 min", "en malla o papel"],
  ["pan-congelado-y-precocido", "Pan Congelado y Barras Precocidas", "180 °C (355 °F)", "5–8 min", "humedecer corteza"],
  ["pan-tostado-y-picatostes", "Tostadas y Picatostes (Croutons)", "180 °C (355 °F)", "4–6 min", "vigilar desde min 4"],
  ["croissants-y-bolleria-congelada", "Croissants y Bollería de Hojaldre", "170 °C (340 °F)", "10–14 min", "sin apilar"],
  ["pizza-congelada-y-fresca", "Pizza Congelada, Fresca y Recalentada", "185 °C (365 °F)", "6–10 min", "4 min si es recalentado"],
  ["empanadillas-congeladas-y-frescas", "Empanadillas de Masa Oblea", "190 °C (375 °F)", "9–12 min", "pincelar huevo o leche"],
  ["croquetas-congeladas-sin-explotar", "Croquetas Congeladas Sin que Se Abran", "200 °C (390 °F)", "9–12 min", "precalentar obligatorio"],
  ["san-jacobos-y-cordon-bleu-congelados", "San Jacobos y Cordon Bleu Congelados", "190 °C (375 °F)", "12–15 min", "volteo min 7"],
  ["nuggets-y-fingers-congelados", "Nuggets y Fingers Congelados", "195 °C (385 °F)", "9–12 min", "agitar a mitad"],
  ["aros-de-cebolla-congelados", "Aros de Cebolla Congelados", "195 °C (385 °F)", "8–10 min", "una sola capa"],
  ["rabas-y-anillas-calamar-congeladas", "Anillas de Calamar a la Romana Congeladas", "200 °C (390 °F)", "9–11 min", "spray ligero"],
  ["palitos-de-merluza-congelados", "Palitos de Merluza Congelados", "195 °C (385 °F)", "9–11 min", "voltear min 5"],
  ["gyozas-y-dim-sum-congelados", "Gyozas y Empanadillas Asiáticas Congeladas", "185 °C (365 °F)", "8–10 min", "pulverizar agua + aceite"],
  ["rollitos-primavera-congelados", "Rollitos de Primavera Congelados", "195 °C (385 °F)", "10–12 min", "volteo min 6"],
  ["tequenos-congelados", "Tequeños de Queso Congelados", "190 °C (375 °F)", "8–10 min", "sin descongelar"],
  ["yuca-congelada", "Yuca Congelada en Bastones", "195 °C (385 °F)", "15–18 min", "hervir 5 min si es cruda"],
  ["arepas-precocidas-y-frescas", "Arepas de Maíz Precocidas", "190 °C (375 °F)", "12–15 min", "voltear min 7"],
  ["tamales-recalentados", "Tamales Recalentados en su Hoja", "170 °C (340 °F)", "10–14 min", "hoja húmeda"],
  ["lasana-y-canelones-precocinados", "Lasaña y Canelones Precocinados", "175 °C (345 °F)", "14–18 min", "en bandeja apta"],
  ["tortilla-de-patatas-precocinada", "Tortilla de Patatas Refrigerada o Casera", "170 °C (340 °F)", "8–12 min", "molde antiadherente"],
  ["queso-provolone-y-camembert", "Queso Provolone y Camembert Fundido", "185 °C (365 °F)", "8–11 min", "en cazuela cerámica"],
  ["queso-halloumi-a-la-plancha", "Queso Halloumi Dorado", "195 °C (385 °F)", "7–9 min", "no se derrite"],
  ["pan-de-ajo-casero", "Pan de Ajo Crujiente", "180 °C (355 °F)", "5–7 min", "mantequilla o AOVE"],
  ["bizcocho-casero-en-molde", "Bizcocho Esponjoso (Tiempo Según Diámetro)", "160 °C (320 °F)", "25–35 min", "prueba del palillo"],
  ["magdalenas-y-muffins", "Magdalenas y Muffins Esponjosos", "165 °C (330 °F)", "13–16 min", "llenar 2/3 del molde"],
  ["galletas-cookies-masa-fresca", "Cookies y Galletas Caseras", "165 °C (330 °F)", "8–11 min", "reposo 5 min en rejilla"],
  ["brownie-en-molde", "Brownie Jugoso en Molde Cuadrado", "165 °C (330 °F)", "18–22 min", "centro tierno"],
  ["tarta-de-queso-la-vina", "Tarta de Queso Estilo La Viña", "170 °C (340 °F)", "22–28 min", "enfriar antes de desmoldar"],
  ["flan-de-huevo-y-queso", "Flan Casero en Flaneras", "150 °C (300 °F)", "20–26 min", "tapar con papel aluminio"],
  ["granola-casera-crujiente", "Granola de Avena Casera", "155 °C (310 °F)", "12–15 min", "remover cada 4 min"],
  ["avena-horneada-baked-oats", "Avena Horneada (Baked Oats)", "175 °C (345 °F)", "14–18 min", "en ramequín"],
  ["torrijas-saludables", "Torrijas Doradas Sin Fritura", "185 °C (365 °F)", "8–10 min", "volteo cuidadoso"],
  ["patatas-bravas-precocidas", "Patatas en Dados para Bravas", "195 °C (385 °F)", "18–22 min", "2 pasos temperatura"],
  ["arroz-recalentado-y-crujiente", "Recalentar Arroz o Hacer Arroz Crujiente", "175 °C (345 °F)", "6–9 min", "1 cda agua para recalentar"],
  ["pasta-gratinada-en-fuente", "Gratinar Pasta y Macarrones con Queso", "185 °C (365 °F)", "8–11 min", "fuente de vidrio"],
  ["bocadillos-y-sandwiches-calientes", "Sándwiches, Bikini y Bocadillos Crujientes", "185 °C (365 °F)", "5–7 min", "sujetar con palillo"],
  ["fajitas-y-quesadillas", "Quesadillas y Burritos Crujientes", "185 °C (365 °F)", "5–7 min", "evitar que vuele tortilla"],
  ["nachos-gratinados", "Nachos con Queso Fundido", "180 °C (355 °F)", "4–6 min", "en bandeja de papel"],
  ["alitas-adobadas-barbacoa", "Alitas Adobadas y con Salsa BBQ", "190 °C (375 °F)", "20–24 min", "salsa los últimos 4 min"],
  ["codornices-asadas", "Codornices Enteras Asadas", "190 °C (375 °F)", "16–20 min", "pincelar AOVE y tomillo"],
  ["conejo-troceado-al-ajillo", "Conejo Troceado al Ajillo", "185 °C (365 °F)", "24–28 min", "hidratar con vino blanco"],
  ["magret-de-pato", "Magret de Pato con Piel Crujiente", "190 °C (375 °F)", "12–15 min", "cortes en rombo en piel"],
  ["carrilleras-precocinadas", "Terminar Carrilleras y Estofados en Air Fryer", "180 °C (355 °F)", "10–12 min", "en fuente apta"],
  ["bacon-crujiente-en-tiras", "Bacon o Tocino Crujiente Sin Salpicar", "190 °C (375 °F)", "7–10 min", "pan bajo rejilla contra humo"],
  ["jamon-serrano-crujiente-chips", "Crujiente de Jamón Serrano en Lonchas", "180 °C (355 °F)", "4–6 min", "bajo rejilla metálica"],
  ["calabacin-relleno-mitades", "Calabacines Rellenos por la Mitad", "180 °C (355 °F)", "16–20 min", "gratinar últimos 3 min"],
  ["berenjenas-rellenas-mitades", "Berenjenas Rellenas de Carne o Verdura", "185 °C (365 °F)", "18–22 min", "asado previo 12 min"],
  ["pimientos-rellenos", "Pimientos Rellenos de Arroz o Carne", "180 °C (355 °F)", "18–22 min", "de pie en la cesta"],
  ["patatas-hasselback-acordeon", "Patatas Hasselback en Acordeón", "190 °C (375 °F)", "30–36 min", "mantequilla entre cortes"],
  ["chips-de-platano-verde-tostones", "Chips de Plátano Verde", "185 °C (365 °F)", "10–13 min", "láminas de 2 mm"],
  ["boniato-en-chips-finos", "Chips Finos de Boniato", "165 °C (330 °F)", "12–15 min", "baja temp para no quemar"],
  ["chirivias-crujientes", "Chips de Chirivía y Raíces", "175 °C (345 °F)", "11–14 min", "agitar cada 4 min"],
  ["guisantes-y-habas-salteados", "Guisantes y Habas Tiernas", "180 °C (355 °F)", "7–9 min", "en molde cerrado abajo"],
  ["hinojo-asado", "Hinojo Asado en Gajos", "190 °C (375 °F)", "14–17 min", "aceite y limón"],
  ["puerros-asados-enteros", "Puerros Tiernos Asados", "185 °C (365 °F)", "14–18 min", "parte blanca partida"],
  ["repollo-col-en-gajos", "Gajos de Repollo (Col) Asados", "190 °C (375 °F)", "12–15 min", "pincelar AOVE"],
  ["col-lombarda-asada", "Col Lombarda Asada con Manzana", "185 °C (365 °F)", "14–16 min", "en molde de silicona"],
  ["chayote-asado", "Chayote en Cubos", "190 °C (375 °F)", "13–16 min", "especias suaves"],
  ["okra-quimbombo-crujiente", "Okra (Quimbombó) Crujiente Sin Babas", "200 °C (390 °F)", "10–12 min", "cortar entera o mitades"],
  ["setas-shiitake-y-portobello", "Setas Portobello y Shiitake", "190 °C (375 °F)", "8–11 min", "sombrero hacia arriba"],
  ["palitos-de-surimi-crujientes", "Palitos de Cangrejo (Surimi) Crujientes", "190 °C (375 °F)", "7–9 min", "deshilachados en tiras"],
  ["boquerones-en-adobo-air-fryer", "Pescado en Adobo (Cazón / Boquerones)", "195 °C (385 °F)", "10–13 min", "harina de garbanzo"],
  ["rape-en-medallones", "Medallones de Rape", "190 °C (375 °F)", "10–13 min", "no secar en exceso"],
  ["emperador-pez-espada", "Filete de Emperador (Pez Espada)", "190 °C (375 °F)", "8–10 min", "limón y perejil"],
  ["caballa-y-jurel", "Caballa y Jurel en Lomos", "195 °C (385 °F)", "8–11 min", "piel arriba al final"],
  ["boquerones-rebozados-sin-aceite", "Fritura de Pescado Menudo sin Aceite", "195 °C (385 °F)", "9–11 min", "una capa fina"],
  ["alitas-congeladas-sin-descongelar", "Alitas de Pollo Congeladas Sin Descongelar", "195 °C (385 °F)", "26–30 min", "separar a los 10 min"],
  ["pechuga-pollo-congelada", "Pechuga de Pollo Congelada Directa", "180 °C (355 °F)", "22–26 min", "verificar 74 °C centro"],
  ["muslos-pollo-congelados", "Muslos de Pollo Congelados", "185 °C (365 °F)", "28–34 min", "voltear min 15"],
  ["verduras-salteadas-bolsa-congelada", "Mezcla de Verduras Congeladas", "195 °C (385 °F)", "12–15 min", "sin descongelar"],
  ["esparragos-congelados", "Espárragos Congelados", "190 °C (375 °F)", "9–11 min", "aceite a mitad"],
  ["judias-verdes-congeladas", "Judías Verdes Congeladas", "190 °C (375 °F)", "10–13 min", "agitar cada 4 min"],
  ["alcachofas-congeladas", "Corazones de Alcachofa Congelados", "190 °C (375 °F)", "13–16 min", "dorar bordes"],
  ["setas-congeladas", "Setas Congeladas en Air Fryer", "195 °C (385 °F)", "10–13 min", "escurrir exceso agua"],
  ["churros-congelados", "Churros y Porras Congelados", "200 °C (390 °F)", "8–10 min", "spray ligero antes"],
  ["gofres-congelados", "Gofres Congelados Crujientes", "185 °C (365 °F)", "4–6 min", "sin descongelar"],
  ["pan-de-queso-congelado", "Pan de Queso (Pão de Queijo) Congelado", "180 °C (355 °F)", "12–15 min", "espacio para crecer"],
  ["empanadas-congeladas", "Empanadas Congeladas Grandes", "185 °C (365 °F)", "14–17 min", "voltear min 9"],
  ["burritos-congelados", "Burritos Congelados Sin Humedad", "185 °C (365 °F)", "15–18 min", "2 min micro antes opcional"],
  ["lasaña-congelada-individual", "Lasaña Congelada Individual", "175 °C (345 °F)", "22–28 min", "tapar primeros 15 min"],
  ["samosas-congeladas", "Samosas Congeladas", "190 °C (375 °F)", "10–12 min", "voltear min 6"],
  ["falafel-congelado", "Falafel Congelado", "195 °C (385 °F)", "10–12 min", "spray AOVE"],
  ["hamburguesas-veganas-congeladas", "Hamburguesas Vegetales Congeladas", "190 °C (375 °F)", "10–13 min", "volteo min 6"],
  ["albóndigas-veganas-congeladas", "Albóndigas Vegetales", "190 °C (375 °F)", "9–11 min", "agitar cesta"],
  ["filetes-rusos-caseros", "Filetes Rusos Caseros", "190 °C (375 °F)", "12–14 min", "71 °C centro"],
  ["pinchos-morunos-pollo-cerdo", "Pinchos Morunos de Pollo y Cerdo", "195 °C (385 °F)", "11–14 min", "remojar palillos madera"],
  ["costillar-cordero-asado", "Costillar de Cordero", "190 °C (375 °F)", "20–25 min", "reposo 5 min"],
  ["bistec-huevo-desayuno-rapido", "Desayuno Completo en 10 Minutos (Tiempos Combinados)", "185 °C (365 °F)", "8–10 min", "por orden de entrada"],
  ["pan-naan-y-pita", "Pan Pita y Pan Naan Casero o Recalentado", "190 °C (375 °F)", "3–6 min", "agua pulverizada"],
  ["tortillas-maiz-totopos-caseros", "Totopos de Maíz Caseros", "180 °C (355 °F)", "6–8 min", "triángulos de tortilla"],
];
for (const [fs, fname, temp, time, tip] of TIME_TEMP_FOODS) {
  addItem("guias-y-tiempos", "informational", `Tiempo y Temperatura para ${fname} en Freidora de Aire (${temp})`, `tiempo y temperatura ${fname.toLowerCase()} freidora de aire`, `tiempo-temperatura-${fs}-air-fryer`, { meta: { food: fname, temp, time, tip } });
}

// B) 100 Essential Technical Guides in guias-y-tiempos (conversion, °C/°F, safety, electricity, troubleshooting cooking physics)
const TECH_GUIDES_I = [
  ["como-convertir-recetas-horno-a-freidora-de-aire", "Cómo Convertir Cualquier Receta de Horno a Freidora de Aire (Fórmula −20 °C y −20 % Tiempo)", "convertir recetas horno a freidora de aire"],
  ["tabla-conversion-celsius-fahrenheit-air-fryer", "Tabla de Conversión °C a °F para Freidoras de Aire Americanas y Europeas", "conversion celsius fahrenheit freidora de aire"],
  ["tabla-maestra-tiempos-carnes-freidora-aire", "Tabla Maestra de Tiempos y Temperaturas para Carnes en Freidora de Aire", "tabla tiempos carnes freidora de aire"],
  ["tabla-maestra-tiempos-pescados-mariscos-air-fryer", "Tabla Maestra de Tiempos para Pescados y Mariscos en Freidora de Aire", "tabla tiempos pescados freidora de aire"],
  ["tabla-maestra-tiempos-verduras-freidora-aire", "Tabla Maestra de Tiempos para Verduras Frescas y Congeladas en Air Fryer", "tabla tiempos verduras freidora de aire"],
  ["tabla-maestra-tiempos-congelados-freidora-aire", "Tabla Maestra de Alimentos Congelados en Freidora de Aire Sin Descongelar", "tabla tiempos congelados freidora de aire"],
  ["tabla-maestra-tiempos-reposteria-pan-air-fryer", "Tabla Maestra de Repostería, Panes y Postres en Freidora de Aire", "tabla tiempos reposteria freidora de aire"],
  ["como-convertir-recetas-sarten-a-freidora-aire", "Cómo Adaptar Recetas de Sartén y Fritura Profunda a Freidora de Aire", "convertir recetas sarten a freidora de aire"],
  ["cuando-precalentar-y-cuando-no-air-fryer", "Cuándo Es Obligatorio Precalentar tu Freidora de Aire (y Cuándo Te Lo Puedes Saltar)", "cuando precalentar freidora de aire"],
  ["como-ajustar-tiempos-freidora-pequena-vs-xxl", "Cómo Ajustar Tiempos y Temperaturas entre una Air Fryer de 3 L y una de 8 L", "ajustar tiempos freidora pequena vs grande"],
  ["como-recalentar-pizza-en-freidora-de-aire", "Cómo Recalentar Pizza en Freidora de Aire para que Vuelva a Estar Crujiente", "recalentar pizza freidora de aire"],
  ["como-recalentar-pollo-asado-sin-secarlo", "Cómo Recalentar Pollo Asado y Carnes en Air Fryer Sin Resecarlos", "recalentar pollo freidora de aire"],
  ["como-recalentar-patatas-fritas-de-ayer", "Cómo Revivir Patatas Fritas Sobrantes en 3 Minutos con Freidora de Aire", "recalentar patatas fritas air fryer"],
  ["como-recalentar-empanadas-croquetas-sobrantes", "Cómo Recalentar Empanadas, Croquetas y Fritos en Air Fryer en 4 Minutos", "recalentar croquetas empanadas air fryer"],
  ["como-descongelar-carne-pescado-freidora-aire", "Cómo Descongelar Alimentos en Freidora de Aire de Forma Segura (60–80 °C)", "como descongelar en freidora de aire"],
  ["que-rebozados-funcionan-en-freidora-de-aire", "Guía de Rebozados en Air Fryer: Por Qué Fallan las Masas Líquidas y Qué Usar", "que rebozados funcionan en freidora de aire"],
  ["como-usar-papel-aluminio-sin-bloquear-aire", "Cómo Poner Papel Aluminio en Air Fryer Sin Cortar la Convección ni Dañar", "usar papel aluminio correctamente air fryer"],
  ["se-puede-cocinar-arroz-en-freidora-de-aire", "¿Se Puede Hacer Arroz en Freidora de Aire? Método Real en Molde Tapado", "hacer arroz en freidora de aire"],
  ["se-puede-cocinar-pasta-en-freidora-de-aire", "¿Se Puede Cocinar Pasta en Freidora de Aire? Qué Funciona y Qué No", "cocinar pasta en freidora de aire"],
  ["se-pueden-hacer-guisos-sopas-en-air-fryer", "Guisos y Alimentos con Salsa en Freidora de Aire: Límites y Trucos con Molde", "hacer guisos salsas freidora de aire"],
  ["por-que-se-vuelan-alimentos-ligeros-air-fryer", "Cómo Evitar que Queso, Jamón, Tortillas o Espinacas Vuelen hacia la Resistencia", "evitar que vuelen alimentos air fryer"],
  ["truco-agua-debajo-cesta-para-carnes-jugosas", "El Truco de Poner 2 Cucharadas de Agua Bajo la Rejilla: Cuándo Funciona", "poner agua debajo rejilla freidora aire"],
  ["truco-pan-debajo-rejilla-evitar-humo-grasa", "Cómo Evitar Humo al Cocinar Bacon o Chorizo Poniendo Pan o Agua Bajo la Rejilla", "evitar humo bacon freidora de aire"],
  ["cuanto-aceite-usar-exactamente-en-air-fryer", "Cuántas Calorías y Mililitros de Aceite Ahorras Realmente en Air Fryer", "cuanto aceite usar freidora de aire"],
  ["porque-mis-patatas-salen-blandas-en-air-fryer", "7 Razones por las que tus Patatas Salen Blandas en Air Fryer (y Solución)", "por que patatas salen blandas air fryer"],
  ["remojar-patatas-antes-de-freidora-de-aire-ciencia", "Por Qué Remojar las Patatas 30 Minutos Cambia el Crujiente y Baja la Acrilamida", "remojar patatas antes de air fryer"],
  ["mejor-variedad-patata-para-freidora-de-aire", "Qué Variedad de Patata (Agria, Monalisa, Kennebec) Queda Mejor en Air Fryer", "mejor patata para freidora de aire"],
  ["porque-el-pollo-queda-seco-en-freidora-de-aire", "Cómo Lograr Pechuga de Pollo Jugosa en Freidora de Aire (Salmuera y °C)", "evitar pechuga pollo seca air fryer"],
  ["como-marinar-carnes-para-freidora-de-aire", "Guía de Marinados Secos y Húmedos para Air Fryer Sin Quemar Azúcares", "marinar carnes para freidora de aire"],
  ["cuando-anadir-salsa-barbacoa-miel-en-air-fryer", "Por Qué Añadir Salsas con Miel o Azúcar Solo en los Últimos 3 Minutos", "cuando poner salsa barbacoa air fryer"],
  ["como-hornear-bizcochos-sin-que-se-quemen-arriba", "Cómo Evitar que el Bizcocho se Queme Arriba y Quede Crudo Dentro en Air Fryer", "evitar bizcocho crudo dentro air fryer"],
  ["como-hacer-pan-casero-en-freidora-de-aire-guia", "Guía Técnica para Hornear Pan Casero con Corteza Crujiente en Air Fryer", "tecnica hornear pan freidora de aire"],
  ["como-fermentar-masa-en-freidora-de-aire", "Cómo Usar tu Freidora de Aire como Cámara de Fermentación para Masas", "fermentar masa en freidora de aire"],
  ["como-deshidratar-frutas-en-freidora-de-aire", "Cómo Deshidratar Manzana, Naranja y Plátano en tu Freidora de Aire", "deshidratar frutas freidora de aire"],
  ["como-asar-frutos-secos-sin-quemarlos-air-fryer", "Cómo Tostar Frutos Secos y Semillas en Air Fryer Sin Amargor", "tostar frutos secos air fryer"],
  ["como-hacer-huevos-cocidos-sin-olla-air-fryer", "Cómo Hacer Huevos Cocidos Perfectos en Air Fryer (Minuto a Minuto)", "huevos cocidos sin agua air fryer"],
  ["cuanto-cuesta-usar-freidora-de-aire-al-mes-espana", "Cálculo Real en Euros: Cuánto Cuesta Usar la Freidora de Aire al Mes en España", "cuanto cuesta luz freidora aire espana"],
  ["cuanto-cuesta-usar-freidora-aire-latam-usa", "Cálculo de Consumo Eléctrico (kWh) de una Air Fryer en México, USA y Latam", "consumo kwh freidora aire mexico usa"],
  ["freidora-de-aire-y-perdida-de-peso-calorias", "Freidora de Aire y Pérdida de Peso: Ahorro Calórico Real por Plato (Tabla)", "freidora de aire perdida peso calorias"],
  ["freidora-de-aire-y-colesterol-trigliceridos", "Cocción por Convección y Salud Cardiovascular: Menos Grasas Oxidadas", "freidora de aire colesterol salud"],
  ["freidora-de-aire-diabetes-indice-glucemico", "Cocinar Verduras y Proteínas en Air Fryer para Mantener Glucosa Estable", "freidora de aire diabetes alimentacion"],
  ["freidora-de-aire-para-ninos-snacks-saludables", "Cómo Sustituir Ultraprocesados Infantiles por Snacks Caseros en Air Fryer", "snacks saludables ninos air fryer"],
  ["freidora-de-aire-en-verano-no-calienta-cocina", "Por Qué la Freidora de Aire Ahorra Aire Acondicionado en Verano Frente al Horno", "freidora aire verano no calienta cocina"],
  ["como-cocinar-para-1-persona-sin-desperdicio", "Cómo Planificar Comidas Semanales para 1 Persona en Freidora de Aire", "cocinar 1 persona freidora de aire"],
  ["como-cocinar-para-4-personas-en-cesta-5l", "Trucos para Cocinar para 4 Personas en una Freidora de 5 Litros en Tandas", "cocinar 4 personas freidora 5 litros"],
  ["se-puede-abrir-freidora-a-mitad-de-coccion", "¿Se Puede Abrir la Cesta a Mitad de Cocción? Qué Pasa con el Calor", "abrir freidora mitad coccion"],
  ["cuantas-veces-agitar-la-cesta-segun-alimento", "Cuándo Agitar, Voltear o No Tocar la Comida en la Freidora de Aire", "cuando voltear comida freidora de aire"],
  ["como-usar-funcion-grill-en-freidora-de-aire", "Cómo Conseguir Marcas de Parrilla y Sellado Alto en Air Fryer", "usar funcion grill freidora de aire"],
  ["como-hacer-alimentos-gratinados-sin-volar-queso", "Técnica para Gratinar Queso en Freidora de Aire Sin que Salga Volando", "gratinar queso sin que vuele air fryer"],
  ["se-puede-meter-comida-en-tupper-de-plastico", "Por Qué Jamás Debes Meter Envases de Plástico (Aunque Digan Apto Microondas)", "tupper plastico freidora de aire peligro"],
  ["se-puede-meter-papel-film-en-freidora-aire", "Por Qué Está Prohibido el Papel Film en la Freidora de Aire", "papel film freidora de aire peligro"],
  ["se-puede-meter-madera-o-bambu-en-air-fryer", "Madera y Palillos de Bambú en Air Fryer: Remojo Obligatorio y Límites", "madera bambu freidora de aire"],
  ["se-puede-meter-loza-porcelana-en-air-fryer", "Platos de Porcelana y Gres en Freidora de Aire: Cómo Saber si Resisten 200 °C", "porcelana gres freidora de aire"],
  ["se-puede-meter-envases-carton-takeaway-air-fryer", "Por Qué No Debes Recalentar Cajas de Cartón o Papel de Comida Rápida en Air Fryer", "carton comida rapida freidora de aire"],
  ["como-cocinar-con-poco-sal-potenciar-sabor-air-fryer", "Cómo Potenciar el Sabor Sin Exceso de Sal Usando Especias y Convección", "cocinar sin sal sabor air fryer"],
  ["como-evitar-olor-a-pescado-al-cocinar-air-fryer", "Trucos para Cocinar Salmón, Sardinas o Merluza Sin Dejar Olor a Pescado", "evitar olor pescado freidora de aire"],
  ["como-cocinar-verduras-sin-que-queden-crudas-ni-quemadas", "El Equilibrio de Temperatura para Verduras Tiernas por Dentro y Tostadas Fuera", "verduras perfectas freidora de aire"],
  ["diferencia-hornear-160c-vs-freir-200c-air-fryer", "Cuándo Usar 160 °C, 180 °C o 200 °C en Freidora de Aire (Guía de Rangos)", "rangos temperatura 160 180 200 air fryer"],
  ["como-hacer-alimentos-rebozados-con-huevo-y-pan", "Técnica de Doble Rebozado + Spray para Empanados Dorados Sin Aceite Profundo", "tecnica empanado dorado air fryer"],
  ["por-que-el-rebozado-queda-blanco-harinoso", "Por Qué Queda Harina Blanca Cruda en tu Empanado y Cómo Eliminarla al Instante", "rebozado blanco harina air fryer"],
  ["como-cocinar-carne-picada-en-freidora-de-aire", "Cómo Cocinar Carne Picada Suelta para Boloñesa o Tacos en Air Fryer", "cocinar carne picada freidora de aire"],
  ["como-asar-vegetales-para-cremas-en-air-fryer", "Asar Verduras en Freidora de Aire Antes de Triturar: Cremas con 3× Más Sabor", "asar verduras para cremas air fryer"],
  ["como-hacer-aceite-aromatizado-para-spray", "Por Qué No Poner Hierbas Sueltas en el Pulverizador y Cómo Infusionar Seguro", "aceite aromatizado pulverizador"],
  ["como-aprovechar-calor-residual-freidora-aire", "Aprovechamiento del Calor Residual al Apagar tu Air Fryer para Ahorrar Luz", "calor residual freidora de aire"],
  ["diferencia-congelado-precocido-vs-crudo-tiempos", "Cómo Diferenciar Productos Precocidos vs Crudos Congelados para Ajustar Minutos", "precocido vs crudo congelado air fryer"],
  ["cuanto-tiempo-dejar-reposar-carnes-tras-air-fryer", "La Regla del Reposo de 5 Minutos en Carnes Hechas en Freidora de Aire", "reposo carnes tras freidora de aire"],
  ["como-cocinar-cortes-gruesos-vs-finos-air-fryer", "Ajuste de Temperatura en Cortes Gruesos (>3 cm) vs Filetes Finos", "cortes gruesos vs finos air fryer"],
  ["como-usar-bicarbonato-para-alitas-extra-crujientes", "La Ciencia del Polvo de Hornear en Alitas y Pollo de Air Fryer", "polvo hornear alitas crujientes"],
  ["se-puede-hacer-merengue-o-suspiros-en-air-fryer", "Horneado a Baja Temperatura (90–110 °C) en Air Fryer: Merengues y Tomates", "baja temperatura 100 grados air fryer"],
  ["como-hacer-huevos-escalfados-en-air-fryer", "Huevos Escalfados en Ramequín con Agua Caliente dentro de la Freidora de Aire", "huevos escalfados freidora de aire"],
  ["como-cocinar-legumbres-cocidas-crujientes", "Guía de Legumbres Crujientes en Air Fryer: Garbanzos, Lentejas y Alubias", "legumbres crujientes freidora de aire"],
  ["como-tostar-pan-molde-sin-que-se-vuele", "Cómo Tostar Pan de Molde y Hacer Sándwiches en Air Fryer Sin que Vuele la Tapa", "tostar pan molde freidora de aire"],
  ["como-hacer-frutos-secos-especiados-air-fryer", "Cómo Adherir Especias a Almendras y Nueces con Clara de Huevo en Air Fryer", "frutos secos especiados air fryer"],
  ["como-asar-castanas-sin-que-exploten", "Corte Exacto y Remojo para Asar Castañas en Air Fryer Sin que Exploten", "asar castanas sin que exploten air fryer"],
  ["como-pelar-pimientos-asados-en-air-fryer-facil", "Truco del Bol Tapado 10 Minutos para Pelar Pimientos Asados en Air Fryer", "pelar pimientos asados air fryer"],
  ["como-pelar-tomates-en-freidora-de-aire", "Escaldado en Seco: Cómo Pelar Tomates en 4 Minutos con Freidora de Aire", "pelar tomates freidora de aire"],
  ["como-ablandar-mantequilla-o-fundir-chocolate", "Fundir Chocolate o Mantequilla en Air Fryer Sin Quemarlos (Baja Temperatura)", "fundir chocolate freidora de aire"],
  ["guia-primer-dia-con-freidora-de-aire", "Checklist del Primer Día con tu Freidora de Aire: Lavado, Curado y 3 Pruebas", "primer dia con freidora de aire"],
  ["seguridad-alimentaria-temperaturas-pollo-cerdo-pescado", "Seguridad Alimentaria en Air Fryer: Temperaturas Críticas y Zona de Peligro", "seguridad alimentaria temperaturas air fryer"],
  ["como-evitar-contaminacion-cruzada-en-cesta", "Prevención de Contaminación Cruzada (Alergias y Gluten) en Freidora de Aire", "contaminacion cruzada gluten air fryer"],
  ["cocinar-sin-precalentar-cuantos-minutos-sumar", "Si No Precalientas la Air Fryer: Cuántos Minutos Exactos Debes Añadir", "cuantos minutos sumar sin precalentar"],
  ["como-calcular-raciones-por-litros-familia", "Guía de Raciones Reales por Litro de Freidora (De 2 L hasta 10 L)", "raciones reales por litro freidora"],
  ["como-hacer-croutons-con-pan-duro-air-fryer", "Aprovechamiento del Pan Duro en 5 Minutos: Picatostes y Pan Rallado Casero", "aprovechar pan duro freidora de aire"],
  ["como-hacer-ajo-en-polvo-y-hierbas-secas-air-fryer", "Cómo Secar Hierbas Aromáticas (Orégano, Albahaca, Perejil) en Air Fryer", "secar hierbas aromaticas air fryer"],
  ["como-cocinar-pescado-envuelto-papillote-air-fryer", "Técnica Papillote en Papel Pergamino dentro de la Freidora de Aire", "papillote pescado freidora de aire"],
  ["como-cocinar-pollo-con-piel-extra-crujiente", "Secado al Aire en Nevera: El Secreto de Chef para Piel de Pollo Crujiente", "piel pollo crujiente air fryer"],
  ["uso-maicena-en-freidora-de-aire-crujiente", "Por Qué 1 Cucharadita de Maicena Transforma Patatas, Tofu y Pollo en Air Fryer", "maicena crujiente freidora de aire"],
  ["como-hacer-caldo-huesos-asados-en-air-fryer", "Asar Huesos y Verduras en Air Fryer para Caldos Caseros Más Intensos", "asar huesos caldo freidora de aire"],
  ["como-conservar-comida-hecha-en-air-fryer", "Cómo Enfriar y Guardar Preparaciones de Air Fryer Sin Perder Textura", "conservar comida hecha en air fryer"],
  ["errores-con-alimentos-congelados-en-air-fryer", "6 Errores al Cocinar Congelados en Freidora de Aire que Arruinan el Dorado", "errores congelados freidora de aire"],
  ["como-calibrar-tu-freidora-con-prueba-de-tostada", "La Prueba de la Tostada: Descubre los Puntos Calientes de tu Freidora de Aire", "prueba tostada puntos calientes air fryer"],
  ["tiempo-coccion-alimentos-altitud-montana", "Cómo Afecta la Altitud (>1,500 m) a la Repostería en Freidora de Aire", "altitud reposteria freidora de aire"],
  ["cocinar-dos-alimentos-distintos-cesta-unica", "Cómo Cocinar Proteína y Verdura en Una Sola Cesta por Fases de Tiempo", "cocinar dos alimentos una cesta"],
  ["como-hacer-huevos-duros-faciles-de-pelar-air-fryer", "El Choque Térmico en Hielo para Pelar Huevos de Air Fryer en 5 Segundos", "pelar huevos duros air fryer"],
  ["como-reducir-humedad-verduras-antes-air-fryer", "Técnicas de Deshidratación Previa para Berenjena, Calabacín y Patata", "quitar humedad verduras air fryer"],
  ["como-usar-salsa-soja-y-teriyaki-sin-quemar", "Control de Glaseados Asiáticos en Freidora de Aire Sin Carbonizar la Cesta", "glaseados teriyaki freidora de aire"],
  ["cuanto-tiempo-dejar-enfriar-freidora-entre-tandas", "¿Hay que Esperar Entre Tandas en la Freidora de Aire? Límite de Uso Continuo", "usar freidora varias tandas seguidas"],
  ["como-hacer-chips-verduras-sin-quemar-bordes", "Control de Temperatura (150–165 °C) para Chips de Verduras Parejos", "chips verduras sin quemar air fryer"],
  ["porque-algunas-recetas-americanas-queman-en-europa", "Por Qué las Recetas de Air Fryer de EE. UU. Suelen Quemarse si No Conviertes °F y Potencia", "recetas americanas air fryer fahrenheit"],
  ["guia-completa-empezar-con-freidora-de-aire", "Manual Completo para Dominar tu Freidora de Aire en 7 Días", "manual dominar freidora de aire"],
];
for (const [slug, title, kw] of TECH_GUIDES_I) {
  addItem("guias-y-tiempos", "informational", title, kw, slug);
}

// =========================================================================
// 7. LIMPIEZA, AVERIAS Y SEGURIDAD (T: 15, I: 145)
// =========================================================================
const LIMPIEZA_T = [
  ["mejores-cepillos-limpieza-resistencia-freidora", "Mejores Cepillos de Mango Largo para Limpiar la Resistencia de tu Air Fryer", "cepillo limpiar resistencia freidora aire"],
  ["mejores-esponjas-antirayaduras-antiadherente", "Mejores Esponjas y Estropajos Suaves que No Rayan el Antiadherente", "esponjas no rayan antiadherente"],
  ["mejores-desengrasantes-naturales-cocina-air-fryer", "Mejores Desengrasantes Biodegradables Seguros para Cestas de Air Fryer", "desengrasante natural cesta freidora"],
  ["mejores-pastillas-limpieza-bicarbonato-cocina", "Mejores Limpiadores con Bicarbonato y Ácido Cítrico para Grasa Quemada", "limpiador bicarbonato acido citrico grasa"],
  ["mejores-fusibles-termicos-repuesto-air-fryer", "Fusibles Térmicos de Repuesto para Freidoras de Aire: Especificaciones (185–240 °C)", "fusible termico repuesto freidora aire"],
  ["mejores-microinterruptores-seguridad-repuesto", "Microinterruptores de Puerta/Cesta de Repuesto para Freidoras de Aire", "microinterruptor repuesto freidora aire"],
  ["mejores-panos-microfibra-cocina-acero-inox", "Mejores Paños de Microfibra Sin Pelusa para Limpiar Acero Inoxidable y Pantallas", "panos microfibra acero inoxidable"],
  ["mejores-limpiadores-acero-inoxidable-antihuellas", "Mejores Limpiadores de Acero Inoxidable para Carcasas de Air Fryer y Hornos", "limpiador acero inoxidable carcasa"],
  ["mejores-guantes-limpieza-nitrilo-cocina", "Mejores Guantes de Limpieza para Desengrasar Hornos y Freidoras", "guantes limpieza cocina desengrasante"],
  ["mejores-rascadores-silicona-nylon-antiadherente", "Mejores Rascadores de Nylon y Silicona para Grasa Pegada Sin Rayar", "rascador nylon silicona antiadherente"],
  ["mejores-limpiadores-vapor-mano-cocina", "Mejores Limpiadores a Vapor de Mano para Desengrasar Hornos y Rejillas", "limpiador vapor mano cocina grasa"],
  ["mejores-filtros-repuesto-instant-vortex", "Filtros Antiolores de Repuesto Compatibles con Instant Vortex OdorErase", "filtros repuesto instant vortex"],
  ["mejores-revestimientos-protectores-encimera-calor", "Mejores Protectores de Silicona Antideslizantes para Evitar Vibraciones", "protector silicona antivibracion freidora"],
  ["mejores-multimetros-basicos-diagnosticar-averias", "Mejores Multímetros Básicos para Comprobar Continuidad de Resistencia y Fusible", "multimetro comprobar resistencia freidora"],
  ["mejores-cestas-repuesto-universales-medidas", "Guía de Compra de Cestas y Rejillas de Repuesto Universales por Diámetro", "cesta repuesto universal freidora aire"],
];
for (const [slug, title, kw] of LIMPIEZA_T) {
  addItem("limpieza-y-mantenimiento", "transactional", title, kw, slug);
}

// 145 distinct Informational troubleshooting, cleaning, error codes & safety guides
const LIMP_INFO = [
  ["como-limpiar-resistencia-freidora-de-aire-grasa", "Cómo Limpiar la Resistencia Superior de tu Freidora de Aire Paso a Paso", "como limpiar resistencia freidora de aire"],
  ["como-quitar-grasa-quemada-pegada-cesta", "Cómo Quitar la Grasa Quemada e Incrustada de la Cesta Sin Rayarla", "quitar grasa quemada cesta freidora"],
  ["como-limpiar-freidora-de-aire-con-bicarbonato-y-vinagre", "Limpiar Freidora de Aire con Bicarbonato y Vinagre: Cuándo Sí y Cuándo No", "limpiar freidora con bicarbonato y vinagre"],
  ["limpiar-freidora-aire-con-pastilla-lavavajillas-peligro", "El Mito de Hervir una Pastilla de Lavavajillas Dentro de la Air Fryer (Riesgo Real)", "pastilla lavavajillas dentro freidora peligro"],
  ["se-puede-meter-cesta-freidora-en-lavavajillas", "¿Se Puede Meter la Cesta en el Lavavajillas? Cómo Afecta al Antiadherente", "meter cesta freidora en lavavajillas"],
  ["como-quitar-olor-a-pescado-freidora-de-aire", "Cómo Eliminar el Olor a Pescado de la Freidora de Aire en 10 Minutos", "quitar olor pescado freidora de aire"],
  ["como-quitar-olor-a-quemado-freidora-de-aire", "Cómo Quitar el Olor a Comida Quemada de la Cavidad y Ventilador", "quitar olor quemado freidora de aire"],
  ["como-quitar-olor-a-plastico-freidora-nueva", "Cómo Eliminar el Olor a Fábrica de una Freidora de Aire Nueva con Limón", "quitar olor plastico freidora nueva"],
  ["como-quitar-capa-pegajosa-spray-aceite-cesta", "Cómo Eliminar la Capa Pegajosa Amarilla que Dejan los Sprays Comerciales", "quitar capa pegajosa spray cesta"],
  ["cesta-freidora-se-esta-pelando-es-peligroso", "Mi Freidora de Aire Se Está Pelando por Dentro: ¿Es Peligroso Seguir Usándola?", "cesta freidora se pela es peligroso"],
  ["como-reparar-o-sustituir-cesta-rayada", "Qué Hacer si Se Rayó el Antiadherente de tu Cesta (Repuesto vs Molde)", "cesta rayada freidora que hacer"],
  ["como-limpiar-ventilador-superior-air-fryer", "Cómo Limpiar las Aspas del Ventilador Superior Sin Mojar el Motor", "como limpiar ventilador freidora de aire"],
  ["como-limpiar-panel-tactil-y-exterior-air-fryer", "Cómo Limpiar el Panel Digital y Carcasa Sin Borrar los Iconos", "limpiar pantalla tactil freidora aire"],
  ["como-limpiar-ventana-cristal-freidora-aire", "Cómo Desengrasar el Doble Cristal de Freidoras con Ventana Sin Empañarlo", "limpiar ventana cristal freidora aire"],
  ["como-limpiar-freidora-de-cristal-borosilicato", "Mantenimiento y Limpieza de Freidoras de Aire con Bol de Vidrio", "limpiar freidora de aire cristal"],
  ["como-limpiar-freidora-de-acero-inoxidable", "Cómo Limpiar Rejillas y Paredes de Acero Inoxidable Sin Dejar Cercos", "limpiar freidora acero inoxidable"],
  ["se-puede-usar-kh7-o-desengrasante-en-air-fryer", "¿Se Puede Usar KH-7 o Desengrasantes Fuertes en una Freidora de Aire?", "usar kh7 desengrasante freidora aire"],
  ["se-puede-usar-limpiahornos-en-freidora-de-aire", "Por Qué Jamás Debes Usar Limpiahornos con Sosa Cáustica en tu Air Fryer", "limpiahornos freidora de aire peligro"],
  ["por-que-se-oxida-la-rejilla-o-tornillos-cesta", "Por Qué Aparece Óxido en los Tornillos de la Cesta y Cómo Prevenirlo", "oxido tornillos cesta freidora aire"],
  ["como-secar-freidora-aire-despues-de-lavarla", "Secado Correcto de la Cesta y Rejilla para Evitar Corrosión y Malos Olores", "como secar cesta freidora de aire"],
  ["cuanto-esperar-para-lavar-cesta-caliente", "Choque Térmico: Por Qué Nunca Debes Mojar la Cesta Caliente Bajo el Grifo", "mojar cesta caliente choque termico"],
  ["freidora-de-aire-no-enciende-diagnostico", "Mi Freidora de Aire No Enciende Nada: 7 Comprobaciones Paso a Paso", "freidora de aire no enciende solucion"],
  ["freidora-de-aire-salta-diferencial-plomos", "Por Qué Salta el Diferencial o los Plomos al Encender la Freidora de Aire", "freidora de aire hace saltar diferencial"],
  ["freidora-de-aire-echa-humo-blanco-causas", "Humo Blanco en la Freidora de Aire: Causas de Grasa vs Avería Eléctrica", "humo blanco freidora de aire causas"],
  ["freidora-de-aire-echa-humo-negro-que-hacer", "Humo Negro u Olor Eléctrico en Air Fryer: Protocolo de Seguridad Inmediato", "humo negro freidora de aire peligro"],
  ["freidora-de-aire-se-apaga-antes-de-terminar", "Por Qué la Freidora Se Apaga Antes de Acabar el Tiempo (Termostato/Sensor)", "freidora se apaga antes de terminar"],
  ["freidora-de-aire-no-detecta-la-cesta-cerrada", "La Freidora No Detecta que la Cesta Está Cerrada: Fallo del Microinterruptor", "freidora no detecta cesta cerrada"],
  ["freidora-de-aire-calienta-pero-no-dora", "La Freidora Calienta Poco y No Dora la Comida: Causas Eléctricas y de Uso", "freidora calienta poco no dora"],
  ["freidora-de-aire-se-sobrecalienta-quema-todo", "Mi Freidora Quema Toda la Comida: Fallo del Sensor NTC o Termostato", "freidora sobrecalienta quema comida"],
  ["freidora-de-aire-suena-zumbido-o-roce-metalico", "Ruido Metálico o Rozamiento al Girar el Ventilador: Cómo Revisarlo", "ruido metalico ventilador freidora aire"],
  ["freidora-de-aire-vibra-mucho-encimera", "Por Qué Vibra Mucho mi Freidora de Aire y Cómo Estabilizarla", "freidora de aire vibra mucho"],
  ["cesta-freidora-atascada-no-sale-ni-entra", "Cesta Atascada o Difícil de Encajar en Freidora de Aire: Solución Segura", "cesta freidora atascada no cierra"],
  ["mango-asa-freidora-aire-flojo-o-roto", "Cómo Apretar o Sustituir el Mango Flojo de la Cesta de tu Air Fryer", "mango flojo cesta freidora aire"],
  ["temporizador-mecanico-no-avanza-air-fryer", "El Temporizador de Rueda No Avanza ni Suena: Causas y Solución", "temporizador rueda no avanza freidora"],
  ["botones-tactiles-se-pulsan-solos-vapor", "Pantalla Táctil Loca o Que Se Pulsa Sola por Humedad y Vapor", "pantalla tactil se pulsa sola freidora"],
  ["luz-interior-freidora-no-enciende-cambio", "La Luz Interior de mi Freidora de Aire Se Fundió: ¿Se Puede Cambiar?", "cambiar luz interior freidora aire"],
  ["cable-caliente-freidora-aire-es-normal", "¿Es Normal que el Cable o Enchufe de la Freidora Se Caliente?", "cable enchufe caliente freidora aire"],
  ["agua-entro-en-motor-freidora-que-hacer", "Se Mojó la Base o Entró Agua en la Freidora de Aire: Qué Hacer Antes de Enchufar", "entro agua freidora de aire que hacer"],
  ["como-cambiar-fusible-termico-freidora-aire", "Qué Es el Fusible Térmico de una Freidora de Aire y Cómo Saber si Está Fundido", "fusible termico fundido freidora aire"],
  ["como-comprobar-resistencia-freidora-multimetro", "Cómo Comprobar con Multímetro si la Resistencia Está Cortada", "comprobar resistencia freidora multimetro"],
  ["cuando-reparar-vs-comprar-nueva-freidora", "Reparar vs Comprar Nueva Freidora de Aire: Regla del 50 % y Seguridad", "reparar o comprar nueva freidora aire"],
  ["error-e1-freidora-de-aire-significado", "Código de Error E1 en Freidora de Aire: Causas del Sensor NTC y Solución", "error e1 freidora de aire"],
  ["error-e2-freidora-de-aire-significado", "Código de Error E2 en Freidora de Aire: Cortocircuito en Sonda Térmica", "error e2 freidora de aire"],
  ["error-e3-freidora-de-aire-significado", "Código de Error E3 en Freidora de Aire: Protección por Sobrecalentamiento", "error e3 freidora de aire"],
  ["error-e4-e5-e6-freidora-de-aire", "Códigos de Error E4, E5 y E6 en Freidoras de Aire: Tabla de Diagnóstico", "error e4 e5 e6 freidora de aire"],
  ["error-shut-open-pot-ninja-freidora", "Error «SHUT», «POT» o «OPEN» en Freidoras Ninja: Cómo Solucionarlo", "error shut pot ninja air fryer"],
  ["error-slide-ninja-dual-zone", "Error «SLIDE» o «ADD FOOD» en Ninja Dual Zone: Qué Significa y Qué Hacer", "error slide ninja dual zone"],
  ["error-cosori-e1-e2-e3-reset", "Códigos de Error en Freidoras Cosori (E1, E2, E3) y Cómo Hacer Reset", "errores cosori e1 e2 e3 reset"],
  ["error-cecotec-cecofry-e1-e2-no-calienta", "Códigos de Error y Reseteo de Fábrica en Cecotec Cecofry", "errores cecotec cecofry reset"],
  ["error-xiaomi-smart-air-fryer-wifi-e1", "Errores Comunes en Xiaomi Smart Air Fryer (E1, E2, Fallo WiFi y Reset)", "errores xiaomi smart air fryer"],
  ["error-philips-airfryer-e1-parpadeo", "Código E1 y Luces Parpadeantes en Philips Airfryer: Diagnóstico", "error e1 philips airfryer"],
  ["error-instant-vortex-c1-c2-c6", "Códigos C1, C2, C6 y C7 en Instant Vortex: Soluciones Paso a Paso", "errores c1 c2 c6 instant vortex"],
  ["error-moulinex-tefal-easy-fry", "Errores E1/E2 y Bloqueo de Panel en Moulinex y Tefal Easy Fry", "errores moulinex tefal easy fry"],
  ["error-gourmia-e1-e2-reset", "Códigos de Error en Freidoras Gourmia y Cómo Reiniciar el Panel", "errores gourmia freidora aire"],
  ["error-oster-freidora-horno-reset", "Cómo Reiniciar y Solucionar Errores en Freidoras y Hornos Oster", "errores freidora oster solucion"],
  ["como-cambiar-grados-f-a-c-cosori", "Cómo Cambiar de Fahrenheit (°F) a Celsius (°C) en Freidoras Cosori", "cambiar fahrenheit a celsius cosori"],
  ["como-cambiar-grados-f-a-c-ninja", "Cómo Cambiar de °F a °C en Freidoras Ninja Foodi y Dual Zone", "cambiar fahrenheit a celsius ninja"],
  ["como-cambiar-grados-f-a-c-gourmia-instant", "Cómo Cambiar de °F a °C en Gourmia, Instant Vortex, Oster y Chefman", "cambiar fahrenheit a celsius gourmia instant"],
  ["como-quitar-pitido-sonido-freidora-aire", "Cómo Silenciar o Bajar el Pitido de tu Freidora de Aire por Marca", "quitar sonido pitido freidora de aire"],
  ["frecuencia-limpieza-profunda-resistencia", "Calendario de Mantenimiento: Limpieza Diaria, Semanal y Mensual de Air Fryer", "cada cuanto limpiar resistencia air fryer"],
  ["peligro-dejar-freidora-enchufada-sin-usar", "¿Es Seguro Dejar la Freidora de Aire Enchufada en Standby? Consumo y Riesgo", "dejar freidora enchufada peligro"],
  ["distancia-seguridad-muebles-altos-vapor", "Distancia Mínima Bajo Armarios de Cocina para No Despegar la Melamina", "distancia muebles altos freidora vapor"],
  ["como-evitar-incendio-papel-pergamino-air-fryer", "Seguridad Contra Incendios en Air Fryer: Las 5 Reglas de Oro con Papel y Aceite", "seguridad incendios freidora de aire"],
  ["que-hacer-si-se-quema-papel-dentro-freidora", "Qué Hacer si Prende un Papel Dentro de la Freidora (Nunca Eches Agua)", "se quemo papel dentro freidora que hacer"],
  ["como-guardar-freidora-de-aire-si-no-la-usas", "Cómo Almacenar Correctamente tu Freidora de Aire Sin Humedad ni Olores", "como guardar freidora de aire"],
  ["mantenimiento-topes-silicona-rejilla-no-perder", "Cómo Cuidar los Topes de Goma de la Rejilla para Que No Se Caigan ni Rayen", "cuidar topes goma rejilla freidora"],
  ["por-que-gotea-grasa-por-debajo-freidora", "Por Qué Gotea Aceite o Agua por la Base de la Freidora de Aire", "gotea grasa agua debajo freidora"],
  ["condensacion-agua-encimera-salida-vapor", "Por Qué Sale Vapor y Mojado Detrás de la Freidora (y Cómo Evitarlo)", "vapor condensacion detras freidora aire"],
  ["grasa-amarilla-en-carcasa-blanca-como-quitar", "Cómo Quitar el Amarilleo y Salpicaduras de Grasa en Freidoras Blancas", "quitar manchas amarillas freidora blanca"],
  ["limpieza-cesta-sin-quitar-antiadherente-pasos", "Protocolo de Remojo Tibio para Limpiar Sin Frotar Fuerte el Antiadherente", "remojo tibio limpiar cesta air fryer"],
  ["se-puede-usar-estropajo-verde-en-air-fryer", "Por Qué el Estropajo Verde Abrasivo Destruye el Antiadherente en 5 Lavados", "estropajo verde dana cesta freidora"],
  ["como-limpiar-ranuras-rejilla-donde-no-llega-esponja", "Truco para Limpiar las Ranuras Estrechas de la Rejilla de Freidora", "limpiar ranuras rejilla freidora aire"],
  ["como-limpiar-borde-goma-puerta-horno-air-fryer", "Cómo Limpiar la Junta y Bisagras de Hornos Freidora Sin Resecar la Goma", "limpiar junta puerta horno freidora"],
  ["como-limpiar-tambor-giratorio-malla-acero", "Cómo Desengrasar un Tambor Giratorio de Malla Metálica Fácilmente", "limpiar tambor giratorio horno freidora"],
  ["como-desmontar-cesta-para-limpiar-entre-cristales", "Cómo Limpiar Manchas Entre los Dos Cristales de la Ventana de tu Air Fryer", "limpiar entre cristales ventana air fryer"],
  ["como-limpiar-espeton-rostizador-grasa-quemada", "Cómo Dejar Como Nuevo el Espetón Rostizador Tras Asar Pollo", "limpiar espeton rostizador grasa"],
  ["cuanto-tiempo-debe-enfriarse-antes-de-guardar", "Cuánto Tiempo Dejar Enfriar tu Freidora de Aire Antes de Guardarla en un Armario", "cuanto enfriar freidora antes guardar"],
  ["por-que-se-desconecta-wifi-freidora-smart", "Solución a Problemas de Conexión WiFi 2.4 GHz en Freidoras Inteligentes", "freidora smart no conecta wifi 2.4ghz"],
  ["como-actualizar-firmware-app-cosori-xiaomi", "Cómo Actualizar la App y Firmware de tu Freidora Smart Sin Errores", "actualizar app freidora smart"],
  ["como-reclamar-garantia-freidora-amazon-fabricante", "Cómo Tramitar Garantía y Recall de Seguridad en Freidoras de Aire", "garantia recall seguridad freidora aire"],
  ["como-reciclar-freidora-de-aire-vieja-raee", "Dónde y Cómo Reciclar Correctamente una Freidora de Aire Estropeada (RAEE)", "donde reciclar freidora de aire vieja"],
];
for (const [slug, title, kw] of LIMP_INFO) {
  addItem("limpieza-y-mantenimiento", "informational", title, kw, slug);
}

// Fill remaining limpieza-y-mantenimiento informational slots (to reach 145) with distinct brand-specific cleaning & troubleshooting guides
const BRAND_MAINT = [
  ["cosori-turboblaze", "Cosori TurboBlaze"],
  ["cosori-dual-blaze", "Cosori Dual Blaze"],
  ["ninja-dual-zone", "Ninja Dual Zone"],
  ["ninja-max-pro", "Ninja MAX Pro"],
  ["cecotec-cecofry", "Cecotec Cecofry"],
  ["philips-airfryer", "Philips Airfryer"],
  ["xiaomi-smart-air-fryer", "Xiaomi Smart Air Fryer"],
  ["moulinex-easy-fry", "Moulinex Easy Fry"],
  ["tefal-easy-fry", "Tefal Easy Fry"],
  ["instant-vortex", "Instant Vortex"],
  ["oster-freidora", "Oster"],
  ["gourmia-air-fryer", "Gourmia"],
  ["princess-aerofryer", "Princess Aerofryer"],
  ["russell-hobbs-satisfry", "Russell Hobbs Satisfry"],
  ["aigostar-air-fryer", "Aigostar"],
  ["horno-freidora-bandejas", "Hornos Freidora de Bandejas"],
];
for (const [bs, bname] of BRAND_MAINT) {
  addItem("limpieza-y-mantenimiento", "informational", `Cómo Limpiar a Fondo tu Freidora ${bname} (Cesta, Rejilla y Resistencia)`, `como limpiar freidora ${bname.toLowerCase()}`, `como-limpiar-${bs}`);
  addItem("limpieza-y-mantenimiento", "informational", `Averías Más Frecuentes en ${bname}: Diagnóstico y Soluciones Rápidas`, `averias frecuentes ${bname.toLowerCase()}`, `averias-soluciones-${bs}`);
  addItem("limpieza-y-mantenimiento", "informational", `Cómo Resetear y Recalibrar el Panel de ${bname} Cuando Se Bloquea`, `resetear panel ${bname.toLowerCase()}`, `resetear-panel-${bs}`);
  addItem("limpieza-y-mantenimiento", "informational", `Cómo Proteger el Recubrimiento y Rejilla de ${bname} para Duplicar su Vida`, `cuidar recubrimiento ${bname.toLowerCase()}`, `cuidar-recubrimiento-${bs}`);
}

// =========================================================================
// 8. RECETAS EN FREIDORA DE AIRE (T: 15, I: 180)
// STRICT RULE: 1 master URL per unique dish with real demand (0 dietary-adjective clones!)
// =========================================================================
const RECETAS_T = [
  ["mejores-libros-recetas-saludables-air-fryer", "Mejores Libros de Recetas Saludables y Bajas en Calorías para Air Fryer", "libros recetas saludables freidora aire"],
  ["mejores-libros-recetas-vegetarianas-air-fryer", "Mejores Libros de Recetas Vegetarianas y Veganas en Freidora de Aire", "libros recetas vegetarianas air fryer"],
  ["mejores-libros-reposteria-en-freidora-de-aire", "Mejores Libros de Repostería, Panes y Postres en Freidora de Aire", "libros reposteria freidora de aire"],
  ["mejores-libros-batch-cooking-air-fryer", "Mejores Libros de Batch Cooking y Menús Semanales en Air Fryer", "libros batch cooking freidora de aire"],
  ["mejores-libros-recetas-fitness-proteina-air-fryer", "Mejores Libros de Recetas Fitness Altas en Proteína para Air Fryer", "libros recetas fitness freidora aire"],
  ["mejores-moldes-reposteria-recetas-air-fryer", "Mejores Juegos de Moldes para Hornear Postres y Quiches en Freidora de Aire", "moldes postres quiches freidora aire"],
  ["mejores-sazonadores-pollo-crujiente-air-fryer", "Mejores Sazonadores Naturales para Pollo y Patatas en Freidora de Aire", "sazonadores pollo patatas air fryer"],
  ["mejores-salsas-bajas-calorias-acompanar-air-fryer", "Mejores Salsas Saludables Sin Azúcar Añadido para Platos de Air Fryer", "salsas bajas calorias air fryer"],
  ["mejores-harinas-rebozado-sin-gluten-air-fryer", "Mejores Harinas y Pan Rallado Sin Gluten para Rebozados en Air Fryer", "harinas rebozado sin gluten air fryer"],
  ["mejores-kits-hacer-empanadas-gyozas-air-fryer", "Mejores Moldes Prensadores para Cerrar Empanadas y Gyozas Perfectas", "prensador moldes empanadas gyozas"],
  ["mejores-prensas-hamburguesas-smash-air-fryer", "Mejores Prensas para Hamburguesas Caseras Uniformes en Freidora de Aire", "prensa hamburguesas caseras air fryer"],
  ["mejores-prensas-tofu-extra-crujiente", "Mejores Prensas de Tofu para Conseguir Dados Extra Crujientes en Air Fryer", "prensa tofu crujiente air fryer"],
  ["mejores-descorazonadores-manzana-postres", "Mejores Utensilios de Preparación para Frutas Asadas y Chips Caseros", "utensilios chips fruta manzana air fryer"],
  ["mejores-dispensadores-masa-magdalenas-air-fryer", "Mejores Dispensadores de Masa para Magdalenas y Tortitas Sin Manchar", "dispensador masa magdalenas air fryer"],
  ["mejores-cestas-servir-patatas-presentacion", "Mejores Fuentes y Cestas de Presentación para Servir Frituras Saludables", "cestas servir patatas freidora aire"],
];
for (const [slug, title, kw] of RECETAS_T) {
  addItem("recetas", "transactional", title, kw, slug);
}

// 180 UNIQUE master dishes (checked against all surviving WP recipes — zero overlap, zero adjective clones!)
const UNIQUE_DISHES = [
  // Poultry & Meats (35)
  ["pechuga-pollo-rellena-espinacas-queso", "Pechuga de Pollo Rellena de Espinacas y Queso en Freidora de Aire", "185 °C · 18 min"],
  ["muslos-pollo-crujientes-ajo-limon", "Muslos de Pollo Crujientes al Ajo y Limón en Freidora de Aire", "195 °C · 24 min"],
  ["contramuslos-pollo-miel-mostaza", "Contramuslos de Pollo con Miel y Mostaza en Freidora de Aire", "190 °C · 20 min"],
  ["tiras-pollo-crujientes-cornflakes", "Tiras de Pollo Crujientes con Copos de Maíz en Freidora de Aire", "195 °C · 13 min"],
  ["pollo-teriyaki-con-sesamo", "Pollo Teriyaki Glaseado con Sésamo en Freidora de Aire", "190 °C · 14 min"],
  ["pollo-tandoori-especiado", "Pollo Tandoori Marinado en Yogur en Freidora de Aire", "195 °C · 18 min"],
  ["pollo-al-curry-en-brochetas", "Brochetas de Pollo al Curry y Pimientos en Freidora de Aire", "190 °C · 13 min"],
  ["pollo-asado-entero-hierbas-provenzales", "Pollo Asado Entero con Hierbas Provenzales en Freidora de Aire", "180 °C · 55 min"],
  ["fajitas-de-pollo-y-pimientos", "Fajitas de Pollo y Pimientos en 12 Minutos en Freidora de Aire", "195 °C · 12 min"],
  ["san-jacobos-caseros-jamon-queso", "San Jacobos Caseros Crujientes en Freidora de Aire", "190 °C · 12 min"],
  ["cordon-bleu-pollo-casero", "Cordon Bleu de Pollo Casero en Freidora de Aire", "185 °C · 16 min"],
  ["solomillo-cerdo-salsa-mostaza", "Solomillo de Cerdo Jugoso a la Mostaza en Freidora de Aire", "190 °C · 20 min"],
  ["costillas-barbacoa-tiernas", "Costillas de Cerdo a la Barbacoa en Freidora de Aire", "175 °C · 32 min"],
  ["chuletas-cerdo-ajo-romero", "Chuletas de Cerdo al Ajo y Romero en Freidora de Aire", "195 °C · 13 min"],
  ["torreznos-de-soria-crujientes", "Torreznos Crujientes Sin Salpicaduras en Freidora de Aire", "200 °C · 20 min"],
  ["secreto-iberico-en-tiras", "Secreto Ibérico Dorado en Freidora de Aire", "200 °C · 12 min"],
  ["lomo-saltado-peruano-adaptado", "Lomo Saltado Saludable en Freidora de Aire", "200 °C · 12 min"],
  ["albondigas-pollo-y-calabacin", "Albóndigas Jugosas de Pollo y Calabacín en Freidora de Aire", "190 °C · 13 min"],
  ["hamburguesas-caseras-ternera-queso", "Hamburguesas Caseras de Ternera con Queso Fundido en Freidora de Aire", "190 °C · 11 min"],
  ["entrecot-ternera-al-punto", "Entrecot de Ternera al Punto Perfecto en Freidora de Aire", "200 °C · 9 min"],
  ["pinchos-morunos-tradicionales", "Pinchos Morunos Especiados en Freidora de Aire", "195 °C · 12 min"],
  ["chuletillas-cordero-al-ajillo", "Chuletillas de Cordero al Ajillo en Freidora de Aire", "200 °C · 10 min"],
  ["codornices-escabechadas-asadas", "Codornices Asadas al Limón y Tomillo en Freidora de Aire", "190 °C · 18 min"],
  ["alitas-buffalo-picantes", "Alitas de Pollo Estilo Buffalo Picantes en Freidora de Aire", "200 °C · 22 min"],
  ["alitas-ajo-parmesano", "Alitas de Pollo al Ajo y Parmesano en Freidora de Aire", "200 °C · 22 min"],
  ["pollo-katsu-japones-panko", "Pollo Katsu Japonés con Panko en Freidora de Aire", "195 °C · 14 min"],
  ["kebab-casero-pollo-especiado", "Kebab Casero de Pollo Especiado en Freidora de Aire", "190 °C · 14 min"],
  ["chicharron-cerdo-colombiano-crujiente", "Chicharrón de Cerdo Extra Crujiente en Freidora de Aire", "200 °C · 25 min"],
  ["flamenquines-cordobeses", "Flamenquines Cordobeses Caseros en Freidora de Aire", "195 °C · 13 min"],
  ["libritos-de-lomo-rellenos", "Libritos de Lomo con Jamón y Queso en Freidora de Aire", "190 °C · 12 min"],
  ["brochetas-pavo-y-pina", "Brochetas de Pavo y Piña Caramelizada en Freidora de Aire", "190 °C · 12 min"],
  ["costillas-cordero-hierbas", "Costillas de Cordero a las Finas Hierbas en Freidora de Aire", "195 °C · 14 min"],
  ["pechuga-pavo-adobada-pimenton", "Pechuga de Pavo Adobada al Pimentón en Freidora de Aire", "185 °C · 16 min"],
  ["cachopo-asturiano-air-fryer", "Cachopo Asturiano Crujiente en Freidora de Aire", "195 °C · 14 min"],
  ["choripan-argentino-air-fryer", "Choripán Argentino con Pan Crujiente en Freidora de Aire", "190 °C · 14 min"],

  // Fish & Seafood (28)
  ["salmon-glaseado-miel-soja", "Salmón Glaseado con Miel, Soja y Jengibre en Freidora de Aire", "190 °C · 10 min"],
  ["salmon-costra-pistachos-eneldo", "Salmón con Costra de Pistachos y Eneldo en Freidora de Aire", "185 °C · 11 min"],
  ["salmon-al-limon-y-eneldo", "Lomos de Salmón al Limón y Ajo en Freidora de Aire", "190 °C · 10 min"],
  ["merluza-rebozada-crujiente", "Merluza Crujiente Sin Fritura en Freidora de Aire", "190 °C · 12 min"],
  ["merluza-en-papillote-verduras", "Merluza en Papillote con Verduras en Freidora de Aire", "185 °C · 14 min"],
  ["bacalao-con-costra-alioli", "Bacalao Gratinado con Costra de Alioli en Freidora de Aire", "190 °C · 12 min"],
  ["dorada-a-la-espalda", "Dorada a la Espalda con Ajo y Guindilla en Freidora de Aire", "190 °C · 16 min"],
  ["lubina-con-patatas-panaderas", "Lubina Asada con Patatas Panaderas en Freidora de Aire", "190 °C · 18 min"],
  ["trucha-con-jamon-a-la-navarra", "Trucha a la Navarra en Freidora de Aire", "190 °C · 14 min"],
  ["atun-sellado-con-sesamo-tataki", "Atún Sellado con Sésamo Estilo Tataki en Freidora de Aire", "200 °C · 5 min"],
  ["gambas-al-ajillo-cazuela", "Gambas al Ajillo en Cazuela de Barro en Freidora de Aire", "195 °C · 7 min"],
  ["langostinos-crujientes-coco", "Langostinos Crujientes al Coco en Freidora de Aire", "195 °C · 8 min"],
  ["pulpo-a-la-brasa-con-cachelos", "Pulpo a la Brasa con Cachelos en Freidora de Aire", "200 °C · 9 min"],
  ["boquerones-al-limon-crujientes", "Boquerones Crujientes al Limón en Freidora de Aire", "195 °C · 8 min"],
  ["sardinas-asadas-sin-humo", "Sardinas Asadas Sin Humo ni Olor en Freidora de Aire", "195 °C · 9 min"],
  ["cazon-en-adobo-andaluz", "Cazón en Adobo Andaluz en Freidora de Aire", "195 °C · 11 min"],
  ["tacos-de-pescado-baja-california", "Tacos de Pescado Crujiente Estilo Baja en Freidora de Aire", "195 °C · 10 min"],
  ["hamburguesas-de-salmon-casero", "Hamburguesas Caseras de Salmón y Eneldo en Freidora de Aire", "185 °C · 10 min"],
  ["buñuelos-de-bacalao-esponjosos", "Buñuelos de Bacalao Esponjosos en Freidora de Aire", "190 °C · 10 min"],
  ["mejillones-tigre-gratinados", "Mejillones Tigre Caseros en Freidora de Aire", "195 °C · 9 min"],
  ["vieiras-a-la-gallega", "Vieiras a la Gallega Gratinadas en Freidora de Aire", "190 °C · 8 min"],
  ["zamburinas-a-la-plancha-ajo", "Zamburiñas al Ajo y Perejil en Freidora de Aire", "190 °C · 6 min"],
  ["sepia-a-la-plancha-ajo-perejil", "Sepia Tierna al Ajo y Perejil en Freidora de Aire", "195 °C · 8 min"],
  ["tilapia-al-mojo-de-ajo", "Filetes de Tilapia al Mojo de Ajo en Freidora de Aire", "190 °C · 9 min"],
  ["rape-alangostado-pimenton", "Medallones de Rape al Pimentón en Freidora de Aire", "190 °C · 11 min"],
  ["brochetas-de-rape-y-langostinos", "Brochetas de Rape y Langostinos en Freidora de Aire", "190 °C · 9 min"],
  ["pescado-zarandeado-mexicano", "Pescado Zarandeado Saludable en Freidora de Aire", "190 °C · 12 min"],
  ["croquetas-de-atun-y-patata", "Croquetas Caseras de Atún y Patata en Freidora de Aire", "195 °C · 11 min"],

  // Vegetables, Plant-Based & Sides (45)
  ["patatas-gajo-especiadas-deluxe", "Patatas Gajo Estilo Deluxe con Especias en Freidora de Aire", "195 °C · 20 min"],
  ["patatas-panaderas-con-cebolla", "Patatas Panaderas con Cebolla y Pimiento en Freidora de Aire", "185 °C · 22 min"],
  ["patatas-hasselback-ajo-romero", "Patatas Hasselback al Ajo y Romero en Freidora de Aire", "190 °C · 34 min"],
  ["patatas-asadas-rellenas-atun", "Patatas Asadas Rellenas de Atún y Queso en Freidora de Aire", "200 °C · 42 min"],
  ["boniato-frito-crujiente-bastones", "Bastones de Boniato Crujientes en Freidora de Aire", "195 °C · 16 min"],
  ["boniato-asado-relleno-garbanzos", "Boniato Asado Relleno de Garbanzos Especiados en Freidora de Aire", "195 °C · 38 min"],
  ["coliflor-buffalo-picante", "Coliflor Crujiente Estilo Buffalo en Freidora de Aire", "195 °C · 16 min"],
  ["coliflor-al-curry-dorada", "Coliflor Asada al Curry y Cúrcuma en Freidora de Aire", "190 °C · 15 min"],
  ["brocoli-al-ajo-y-parmesano", "Brócoli Crujiente al Ajo y Parmesano en Freidora de Aire", "185 °C · 9 min"],
  ["coles-de-bruselas-balsamico", "Coles de Bruselas Caramelizadas al Balsámico en Freidora de Aire", "190 °C · 14 min"],
  ["calabacin-crujiente-parmesano", "Bastones de Calabacín al Parmesano en Freidora de Aire", "195 °C · 11 min"],
  ["calabacines-rellenos-atun-verduras", "Calabacines Rellenos Gratinados en Freidora de Aire", "180 °C · 18 min"],
  ["berenjenas-con-miel-de-cana", "Berenjenas Crujientes con Miel de Caña en Freidora de Aire", "195 °C · 13 min"],
  ["berenjenas-a-la-parmesana", "Berenjenas a la Parmesana en Freidora de Aire", "185 °C · 16 min"],
  ["berenjenas-rellenas-carne-verduras", "Berenjenas Rellenas al Horno de Aire", "185 °C · 20 min"],
  ["pimientos-de-padron-sal-gorda", "Pimientos de Padrón en 8 Minutos en Freidora de Aire", "195 °C · 8 min"],
  ["pimientos-del-piquillo-rellenos", "Pimientos del Piquillo Rellenos en Freidora de Aire", "185 °C · 10 min"],
  ["pimientos-asados-para-ensalada", "Pimientos Rojos Asados Pelados Fácilmente en Freidora de Aire", "195 °C · 18 min"],
  ["champinones-rellenos-jamon-queso", "Champiñones Rellenos de Jamón y Queso en Freidora de Aire", "185 °C · 11 min"],
  ["champinones-al-ajillo-air-fryer", "Champiñones al Ajillo Jugosos en Freidora de Aire", "190 °C · 10 min"],
  ["esparragos-trigueros-envueltos-jamon", "Espárragos Trigueros Envueltos en Jamón en Freidora de Aire", "190 °C · 8 min"],
  ["alcachofas-crujientes-con-jamon", "Alcachofas Crujientes en Flor con Jamón en Freidora de Aire", "190 °C · 14 min"],
  ["calabaza-asada-con-romero-y-miel", "Dados de Calabaza Asada con Romero en Freidora de Aire", "190 °C · 17 min"],
  ["ratatouille-de-verduras-mediterraneas", "Verduras Asadas Estilo Ratatouille en Freidora de Aire", "185 °C · 16 min"],
  ["escalivada-catalana-air-fryer", "Escalivada Catalana Auténtica en Freidora de Aire", "190 °C · 22 min"],
  ["tomates-cherry-confitados-queso-feta", "Tomates Cherry Asados con Queso Feta y Albahaca en Freidora de Aire", "185 °C · 12 min"],
  ["aros-de-cebolla-caseros-panko", "Aros de Cebolla Caseros Crujientes en Freidora de Aire", "195 °C · 10 min"],
  ["mazorcas-de-maiz-estilo-elote", "Elotes Callejeros Mexicanos en Freidora de Aire", "195 °C · 14 min"],
  ["garbanzos-especiados-snack-proteico", "Garbanzos Crujientes Especiados en Freidora de Aire", "190 °C · 16 min"],
  ["tofu-crujiente-salsa-cacahuete", "Tofu Extra Crujiente con Salsa de Cacahuete en Freidora de Aire", "195 °C · 15 min"],
  ["hamburguesas-de-lentejas-y-avena", "Hamburguesas Caseras de Lentejas y Avena en Freidora de Aire", "190 °C · 12 min"],
  ["hamburguesas-de-garbanzos-y-espinacas", "Hamburguesas de Garbanzos y Espinacas en Freidora de Aire", "190 °C · 12 min"],
  ["nuggets-de-coliflor-y-queso", "Nuggets Caseros de Coliflor y Queso en Freidora de Aire", "190 °C · 13 min"],
  ["chips-de-kale-crujientes", "Chips de Kale (Col Rizada) en 6 Minutos en Freidora de Aire", "150 °C · 6 min"],
  ["chips-de-calabacin-al-oregano", "Chips Finos de Calabacín al Orégano en Freidora de Aire", "165 °C · 12 min"],
  ["yuca-frita-con-salsa-huancaina", "Yuca Frita Crujiente con Mojo en Freidora de Aire", "195 °C · 16 min"],
  ["tostones-de-platano-verde-crujientes", "Tostones de Plátano Verde Doble Cocción en Freidora de Aire", "190 °C · 14 min"],
  ["platano-maduro-relleno-queso", "Plátano Maduro Asado Relleno de Queso en Freidora de Aire", "185 °C · 16 min"],
  ["judias-verdes-crujientes-sesamo", "Judías Verdes al Sésamo y Ajo en Freidora de Aire", "190 °C · 10 min"],
  ["puerros-gratinados-con-queso", "Puerros Tiernos Gratinados en Freidora de Aire", "185 °C · 15 min"],
  ["setas-portobello-pizza-baja-carbohidratos", "Portobello Pizza Rellenos de Tomate y Mozzarella en Freidora de Aire", "185 °C · 10 min"],
  ["guacamole-con-totopos-caseros-air-fryer", "Totopos de Maíz Caseros Crujientes en 7 Minutos en Freidora de Aire", "180 °C · 7 min"],
  ["cebolla-floreada-blooming-onion", "Cebolla Floreada (Blooming Onion) Saludable en Freidora de Aire", "185 °C · 18 min"],
  ["bolitas-de-brocoli-y-cheddar", "Bocaditos de Brócoli y Queso Cheddar en Freidora de Aire", "190 °C · 11 min"],
  ["frijoles-negros-tostados-crujientes", "Alubias y Frijoles Negros Crujientes al Comino en Freidora de Aire", "190 °C · 14 min"],

  // Snacks, Breakfasts, Breads, Pizzas & Latin/Spanish Classics (40)
  ["tortilla-de-patatas-air-fryer", "Tortilla de Patatas Española Jugosa en Freidora de Aire", "175 °C · 24 min"],
  ["huevos-al-plato-con-tomate-jamon", "Huevos al Plato con Tomate y Jamón en Freidora de Aire", "180 °C · 8 min"],
  ["shakshuka-individual-air-fryer", "Shakshuka Individual con Huevos en Freidora de Aire", "180 °C · 11 min"],
  ["aguacate-relleno-de-huevo-y-salmon", "Aguacate Relleno de Huevo al Horno de Aire", "180 °C · 10 min"],
  ["tostada-francesa-french-toast-air-fryer", "Tostadas Francesas (French Toast) con Canela en Freidora de Aire", "185 °C · 8 min"],
  ["huevos-escoceses-saludables", "Huevos Escoceses Crujientes Sin Aceite Profundo en Freidora de Aire", "185 °C · 14 min"],
  ["quiche-lorraine-sin-masa-o-hojaldre", "Quiche de Espinacas y Queso de Cabra en Freidora de Aire", "170 °C · 20 min"],
  ["pizza-casera-masa-rapida-yogur", "Pizza Casera de Masa Rápida con Yogur en Freidora de Aire", "190 °C · 10 min"],
  ["pizza-en-pan-pita-o-tortilla", "Mini Pizzas Crujientes en Pan Pita en 6 Minutos en Freidora de Aire", "190 °C · 6 min"],
  ["calzone-casero-air-fryer", "Calzone Italiano Casero en Freidora de Aire", "185 °C · 12 min"],
  ["focaccia-italiana-romero", "Focaccia Casera de Romero y AOVE en Freidora de Aire", "175 °C · 16 min"],
  ["pan-casero-rapido-sin-amasado", "Pan Casero Crujiente Sin Amasado en Freidora de Aire", "180 °C · 26 min"],
  ["panecillos-de-yogur-y-avena", "Panecillos Rápidos de Yogur y Avena en Freidora de Aire", "175 °C · 14 min"],
  ["pan-de-ajo-y-queso-fundido", "Pan de Ajo y Queso Gratinado en Freidora de Aire", "180 °C · 6 min"],
  ["pan-de-queso-brasileño-pao-de-queijo", "Pan de Queso Brasileño (Pão de Queijo) Casero en Freidora de Aire", "180 °C · 14 min"],
  ["pan-de-bono-colombiano-air-fryer", "Pandebono Colombiano Calientito en Freidora de Aire", "180 °C · 12 min"],
  ["chipa-paraguayo-argentino-air-fryer", "Chipá Crujiente de Queso y Mandioca en Freidora de Aire", "185 °C · 12 min"],
  ["cachapas-venezolanas-air-fryer", "Cachapas de Maíz Tierno con Queso en Freidora de Aire", "185 °C · 12 min"],
  ["pupusas-salvadorenas-air-fryer", "Pupusas Salvadoreñas Doradas en Freidora de Aire", "190 °C · 12 min"],
  ["gorditas-de-maiz-rellenas", "Gorditas de Maíz Infladas en Freidora de Aire", "190 °C · 10 min"],
  ["flautas-de-pollo-mexicanas", "Flautas de Pollo Crujientes en Freidora de Aire", "195 °C · 10 min"],
  ["chimichangas-crujientes-carne", "Chimichangas Crujientes Sin Fritura en Freidora de Aire", "190 °C · 12 min"],
  ["queso-provolone-al-oregano", "Provolone Fundido con Tomate y Orégano en Freidora de Aire", "185 °C · 9 min"],
  ["queso-camembert-asado-nueces-miel", "Queso Camembert Asado con Nueces y Romero en Freidora de Aire", "185 °C · 10 min"],
  ["brie-envuelto-en-hojaldre", "Queso Brie Envuelto en Hojaldre Dorado en Freidora de Aire", "180 °C · 14 min"],
  ["rollitos-de-hojaldre-jamon-queso", "Palmeras y Rollitos de Hojaldre Salados en Freidora de Aire", "180 °C · 11 min"],
  ["empanada-de-hojaldre-atun-pisto", "Empanada de Hojaldre Rellena de Atún y Pisto en Freidora de Aire", "180 °C · 16 min"],
  ["nachos-supremos-carne-guacamole", "Nachos Gratinados al Estilo Tex-Mex en Freidora de Aire", "180 °C · 6 min"],
  ["sandwich-monte-cristo-saludable", "Sándwich Mixto / Bikini Extra Crujiente en Freidora de Aire", "185 °C · 6 min"],
  ["croque-monsieur-gratinado", "Croque Monsieur con Bechamel Ligera en Freidora de Aire", "185 °C · 8 min"],
  ["bruschettas-tomate-albahaca", "Bruschettas Italianas Crujientes en Freidora de Aire", "185 °C · 5 min"],
  ["huevos-rellenos-gratinados", "Huevos Rellenos de Atún Gratinados en Freidora de Aire", "185 °C · 6 min"],
  ["arancini-italianos-de-risotto", "Arancini Italianos Crujientes de Arroz en Freidora de Aire", "195 °C · 12 min"],
  ["onigiri-tostado-yaki-onigiri", "Yaki Onigiri (Triángulos de Arroz Tostado) en Freidora de Aire", "195 °C · 10 min"],
  ["raviolis-crujientes-al-parmesano", "Raviolis Crujientes Empanados para Dippear en Freidora de Aire", "190 °C · 9 min"],
  ["gnocchi-crujientes-pesto-tomate", "Gnocchi Crujientes por Fuera y Tiernos por Dentro en Freidora de Aire", "195 °C · 12 min"],
  ["salchichas-envueltas-en-hojaldre", "Hojaldres de Salchicha (Pigs in a Blanket) en Freidora de Aire", "185 °C · 10 min"],
  ["palitos-de-queso-halloumi", "Bastones de Queso Halloumi Crujientes en Freidora de Aire", "195 °C · 8 min"],
  ["bolas-de-yuca-rellenas-queso", "Bolitas de Yuca Rellenas de Queso en Freidora de Aire", "195 °C · 12 min"],
  ["anticuchos-de-pollo-peruanos", "Anticuchos de Pollo al Ají Panca en Freidora de Aire", "195 °C · 13 min"],

  // Healthy Desserts, Baking & Breakfast Sweets (32)
  ["tarta-de-queso-la-vina-cremosa", "Tarta de Queso Cremosa Estilo La Viña en Freidora de Aire", "170 °C · 25 min"],
  ["bizcocho-de-yogur-esponjoso", "Bizcocho Clásico de Yogur y Limón en Freidora de Aire", "160 °C · 28 min"],
  ["bizcocho-de-platano-banana-bread", "Pan de Plátano (Banana Bread) Sin Azúcar Añadido en Freidora de Aire", "160 °C · 30 min"],
  ["bizcocho-de-zanahoria-carrot-cake", "Carrot Cake (Bizcocho de Zanahoria y Nueces) en Freidora de Aire", "160 °C · 28 min"],
  ["brownie-de-chocolate-negro", "Brownie Jugoso de Chocolate Negro 70 % en Freidora de Aire", "165 °C · 20 min"],
  ["coulant-de-chocolate-volcan", "Coulant de Chocolate con Centro Fundido en Freidora de Aire", "180 °C · 9 min"],
  ["magdalenas-caseras-con-copete", "Magdalenas Caseras Esponjosas con Copete en Freidora de Aire", "165 °C · 14 min"],
  ["muffins-de-arandanos-y-avena", "Muffins Saludables de Arándanos y Avena en Freidora de Aire", "165 °C · 15 min"],
  ["manzanas-asadas-con-canela-nueces", "Manzanas Asadas Rellenas de Canela y Nueces en Freidora de Aire", "180 °C · 20 min"],
  ["crumble-de-manzana-y-avena", "Crumble de Manzana y Avena Crujiente en Freidora de Aire", "175 °C · 16 min"],
  ["peras-asadas-con-yogur-y-miel", "Peras Asadas con Canela y Yogur Griego en Freidora de Aire", "180 °C · 15 min"],
  ["pina-asada-canela-lima", "Piña Asada Caramelizada con Canela y Lima en Freidora de Aire", "190 °C · 11 min"],
  ["flan-de-huevo-casero-sin-horno", "Flan de Huevo Casero Cremoso en Freidora de Aire", "150 °C · 24 min"],
  ["torrijas-de-semana-santa-air-fryer", "Torrijas Tradicionales Sin Fritura en Freidora de Aire", "185 °C · 9 min"],
  ["donuts-saludables-de-avena-cacao", "Donuts Esponjosos de Avena y Cacao en Freidora de Aire", "170 °C · 10 min"],
  ["roles-de-canela-cinnamon-rolls", "Roles de Canela (Cinnamon Rolls) Caseros en Freidora de Aire", "165 °C · 14 min"],
  ["croissants-de-hojaldre-chocolate", "Mini Croissants de Hojaldre y Chocolate Negro en Freidora de Aire", "175 °C · 11 min"],
  ["empanadillas-de-manzana-canela", "Empanadillas Dulces de Manzana y Canela en Freidora de Aire", "180 °C · 11 min"],
  ["cookies-de-chips-de-chocolate", "Cookies Americanas con Pepitas de Chocolate en Freidora de Aire", "165 °C · 9 min"],
  ["galletas-de-platano-y-avena-3-ingredientes", "Galletas Rápidas de Plátano, Avena y Cacao en Freidora de Aire", "170 °C · 11 min"],
  ["baked-oats-avena-horneada-desayuno", "Avena Horneada (Baked Oats) Tipo Bizcocho en Freidora de Aire", "175 °C · 16 min"],
  ["granola-casera-sin-azucar-refinado", "Granola Casera Crujiente de Avena y Frutos Secos en Freidora de Aire", "155 °C · 14 min"],
  ["tarta-de-manzana-hojaldre-rapida", "Tarta Fina de Manzana y Hojaldre en Freidora de Aire", "175 °C · 15 min"],
  ["pastel-de-queso-japones-esponjoso", "Cheesecake Japonés Esponjoso en Freidora de Aire", "145 °C · 35 min"],
  ["castanas-asadas-otono-air-fryer", "Castañas Asadas Tiernas en 16 Minutos en Freidora de Aire", "200 °C · 16 min"],
  ["bananas-caramelizadas-con-cacao", "Plátanos Caramelizados con Canela y Yogur en Freidora de Aire", "185 °C · 9 min"],
  ["palmeritas-de-hojaldre-crujientes", "Palmeritas de Hojaldre Crujientes en Freidora de Aire", "180 °C · 10 min"],
  ["muffins-de-calabaza-y-especias", "Muffins de Calabaza y Especias (Pumpkin Spice) en Freidora de Aire", "165 °C · 15 min"],
  ["bizcocho-de-naranja-entera", "Bizcocho Jugoso de Naranja Natural en Freidora de Aire", "160 °C · 28 min"],
  ["tarta-santiago-almendra-sin-gluten", "Tarta de Santiago Casera de Almendra en Freidora de Aire", "160 °C · 24 min"],
  ["rosquillas-caseras-de-anis", "Rosquillas Caseras de Anís Sin Freír en Aceite en Freidora de Aire", "175 °C · 11 min"],
  ["pudding-de-pan-aprovechamiento", "Pudding de Pan Casero con Pasas en Freidora de Aire", "160 °C · 24 min"],
];
for (const [slug, title, timing] of UNIQUE_DISHES) {
  addItem("recetas", "informational", title, title.toLowerCase().replace(/[:()]/g, "").replace(/\s+/g, " ").trim(), slug, { meta: { timing, isRecipe: true } });
}

// Verify exact bucket counts!
let totT = 0, totI = 0, totImg = 0;
for (const [cat, tgt] of Object.entries(TARGETS)) {
  const b = buckets[cat];
  const imgs = b.T.filter((x) => x.requiresImage).length;
  console.log(`${cat.padEnd(26)} | T: ${b.T.length}/${tgt.T} | I: ${b.I.length}/${tgt.I} | img: ${imgs}/${tgt.img}`);
  if (b.T.length !== tgt.T || b.I.length !== tgt.I || imgs !== tgt.img) {
    throw new Error(`Bucket mismatch in ${cat}: T=${b.T.length}/${tgt.T}, I=${b.I.length}/${tgt.I}, img=${imgs}/${tgt.img}`);
  }
  totT += b.T.length;
  totI += b.I.length;
  totImg += imgs;
}
if (totT !== 800 || totI !== 800 || totImg !== 20) {
  throw new Error(`Totals mismatch: T=${totT}, I=${totI}, img=${totImg}`);
}

// =========================================================================
// WAVE 1 (20% = 320 items: 160 T including ALL 20 requiresImage + 160 I)
// =========================================================================
const CATS = Object.keys(TARGETS);
const wave1T = [];
const wave1I = [];
const vaultTByCat = Object.fromEntries(CATS.map((c) => [c, []]));
const vaultIByCat = Object.fromEntries(CATS.map((c) => [c, []]));

// Proportional Wave 1 per silo (20% exact per silo & type!)
for (const cat of CATS) {
  const tList = buckets[cat].T;
  const iList = buckets[cat].I;
  // Ensure all requiresImage:true come first in tList
  const sortedT = [...tList.filter((x) => x.requiresImage), ...tList.filter((x) => !x.requiresImage)];
  const wT = Math.round(tList.length * 0.2);
  const wI = Math.round(iList.length * 0.2);
  wave1T.push(...sortedT.slice(0, wT));
  vaultTByCat[cat].push(...sortedT.slice(wT));
  wave1I.push(...iList.slice(0, wI));
  vaultIByCat[cat].push(...iList.slice(wI));
}

// Balance exact 160 / 160 if rounding shifted by 1
while (wave1T.length > 160) {
  const idx = wave1T.findLastIndex((x) => !x.requiresImage);
  const [moved] = wave1T.splice(idx, 1);
  vaultTByCat[moved.category].unshift(moved);
}
while (wave1T.length < 160) {
  const cat = CATS.find((c) => vaultTByCat[c].length > 0);
  wave1T.push(vaultTByCat[cat].shift());
}
while (wave1I.length > 160) {
  const moved = wave1I.pop();
  vaultIByCat[moved.category].unshift(moved);
}
while (wave1I.length < 160) {
  const cat = CATS.find((c) => vaultIByCat[c].length > 0);
  wave1I.push(vaultIByCat[cat].shift());
}

// Order Wave 1: 20 requiresImage:true FIRST, then interleave remaining 140 T + 160 I
const wave1Flagship = wave1T.filter((x) => x.requiresImage);
const wave1OtherT = wave1T.filter((x) => !x.requiresImage);
const wave1Ordered = [...wave1Flagship];
let ti = 0, ii = 0;
while (ti < wave1OtherT.length || ii < wave1I.length) {
  if (ti < wave1OtherT.length) wave1Ordered.push(wave1OtherT[ti++]);
  if (ii < wave1I.length) wave1Ordered.push(wave1I[ii++]);
}
for (const item of wave1Ordered) {
  item.seoStatus = "indexed";
  item.releaseAt = LAUNCH_DATE;
}

// =========================================================================
// VAULT (80% = 1,280 items: 640 T + 640 I)
// Round-Robin across the 8 silos, alternating T <-> I
// Daily schedule: 160 per 30-day cycle = [5, 5, 6] repeated -> 240 days (2026-12-13..2027-08-09)
// =========================================================================
const rrT = [];
const rrI = [];
let remainingT = true;
while (remainingT) {
  remainingT = false;
  for (const cat of CATS) {
    if (vaultTByCat[cat].length > 0) {
      rrT.push(vaultTByCat[cat].shift());
      remainingT = true;
    }
  }
}
let remainingI = true;
while (remainingI) {
  remainingI = false;
  for (const cat of CATS) {
    if (vaultIByCat[cat].length > 0) {
      rrI.push(vaultIByCat[cat].shift());
      remainingI = true;
    }
  }
}

const vaultOrdered = [];
for (let k = 0; k < Math.max(rrT.length, rrI.length); k++) {
  if (k < rrT.length) vaultOrdered.push(rrT[k]);
  if (k < rrI.length) vaultOrdered.push(rrI[k]);
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

let dayOffset = 1; // Starts 2026-12-13
let cursor = 0;
while (cursor < vaultOrdered.length) {
  const dailyQuota = dayOffset % 3 === 0 ? 6 : 5; // [5, 5, 6] => 16 per 3 days => 160 per 30 days exact!
  const relDate = addDays(LAUNCH_DATE, dayOffset);
  for (let c = 0; c < dailyQuota && cursor < vaultOrdered.length; c++) {
    const it = vaultOrdered[cursor++];
    it.seoStatus = "vault";
    it.releaseAt = relDate;
  }
  dayOffset++;
}

const allItems = [...wave1Ordered, ...vaultOrdered];
allItems.forEach((item, idx) => {
  item.id = idx + 1;
});

// Final strict assertions
if (allItems.length !== 1600) throw new Error(`Expected 1600 items, got ${allItems.length}`);
const indexedCount = allItems.filter((x) => x.seoStatus === "indexed").length;
const vaultCount = allItems.filter((x) => x.seoStatus === "vault").length;
const imgFlagged = allItems.filter((x) => x.requiresImage).length;
const imgIndexed = allItems.filter((x) => x.requiresImage && x.seoStatus === "indexed").length;
if (indexedCount !== 320 || vaultCount !== 1280 || imgFlagged !== 20 || imgIndexed !== 20) {
  throw new Error(`Invariant failed: indexed=${indexedCount}, vault=${vaultCount}, img=${imgFlagged}, imgIndexed=${imgIndexed}`);
}

fs.writeFileSync(OUT_PLAN, allItems.map((x) => JSON.stringify(x)).join("\n") + "\n", "utf8");
console.log("\n=== SEO PLAN GENERATED SUCCESSFULLY ===");
console.log(`Total items: ${allItems.length} (${totT} transactional + ${totI} informational)`);
console.log(`Day-1 Active (${LAUNCH_DATE}): ${indexedCount} (includes ${imgIndexed}/20 requiresImage:true)`);
console.log(`Vault (${vaultCount} items): ${vaultOrdered[0].releaseAt} -> ${vaultOrdered[vaultOrdered.length - 1].releaseAt} (${dayOffset - 1} days, 160/30-day cycle)`);
