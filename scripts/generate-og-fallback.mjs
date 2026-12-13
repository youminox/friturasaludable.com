#!/usr/bin/env node
/**
 * Generates lightweight local 1200x675 editorial WebP fallback images (< 45 KB)
 * for OpenGraph (Google Discover) and Recipe JSON-LD without any AI API calls.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const IMG_DIR = path.join(ROOT, "public", "img");
fs.mkdirSync(IMG_DIR, { recursive: true });

const ogSvg = `
<svg width="1200" height="675" viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1c1917"/>
      <stop offset="55%" stop-color="#292524"/>
      <stop offset="100%" stop-color="#3a241b"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#c84b21"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <circle cx="1050" cy="120" r="240" fill="#c84b21" fill-opacity="0.14"/>
  <circle cx="140" cy="590" r="210" fill="#2f6b4f" fill-opacity="0.18"/>
  <rect x="64" y="64" width="1072" height="547" rx="36" fill="none" stroke="#e7dfd3" stroke-opacity="0.18" stroke-width="2"/>

  <!-- Brand Mark -->
  <rect x="104" y="112" width="84" height="84" rx="22" fill="url(#accent)"/>
  <text x="146" y="168" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="40" font-weight="900" fill="#ffffff">FS</text>
  <text x="212" y="148" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="800" fill="#f59e0b" letter-spacing="2">FRITURASALUDABLE.COM</text>
  <text x="212" y="182" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="600" fill="#a7f3d0">Cocina Crujiente · Materiales Seguros Sin PFAS</text>

  <!-- Main Headline -->
  <text x="104" y="305" font-family="system-ui, -apple-system, sans-serif" font-size="68" font-weight="900" fill="#faf6f0">Fritura Saludable</text>
  <text x="104" y="378" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="700" fill="#f3ece1">Freidoras de Aire Sin Tóxicos, Tiempos °C/°F</text>
  <text x="104" y="426" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="700" fill="#f3ece1">y Comparativas Técnicas Independientes</text>

  <!-- Feature Pills -->
  <rect x="104" y="486" width="270" height="56" rx="28" fill="#c84b21"/>
  <text x="239" y="522" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" fill="#ffffff">Tiempos °C / °F</text>

  <rect x="394" y="486" width="290" height="56" rx="28" fill="#2f6b4f"/>
  <text x="539" y="522" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" fill="#ffffff">Sin PFAS / PFOA</text>

  <rect x="704" y="486" width="330" height="56" rx="28" fill="#faf6f0" fill-opacity="0.12" stroke="#faf6f0" stroke-opacity="0.3" stroke-width="1.5"/>
  <text x="869" y="522" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#faf6f0">Guías &amp; Comparativas</text>
</svg>
`;

const recipeSvg = `
<svg width="1200" height="675" viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="rbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#291d18"/>
      <stop offset="55%" stop-color="#3a241b"/>
      <stop offset="100%" stop-color="#1c1917"/>
    </linearGradient>
    <linearGradient id="rbadge" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#c84b21"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#rbg)"/>
  <circle cx="1030" cy="540" r="240" fill="#2f6b4f" fill-opacity="0.22"/>
  <circle cx="1040" cy="120" r="190" fill="#d97706" fill-opacity="0.16"/>
  <rect x="64" y="64" width="1072" height="547" rx="36" fill="none" stroke="#f3ece1" stroke-opacity="0.2" stroke-width="2"/>

  <!-- Top Pill -->
  <rect x="104" y="114" width="380" height="50" rx="25" fill="url(#rbadge)"/>
  <text x="294" y="147" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" fill="#ffffff">RECETA EN FREIDORA DE AIRE</text>

  <!-- Headline -->
  <text x="104" y="275" font-family="system-ui, -apple-system, sans-serif" font-size="62" font-weight="900" fill="#faf6f0">Tiempos Exactos en °C/°F</text>
  <text x="104" y="350" font-family="system-ui, -apple-system, sans-serif" font-size="44" font-weight="800" fill="#fbbf24">Textura Crujiente con Mínimo Aceite</text>
  <text x="104" y="418" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="500" fill="#e7dfd3">Ingredientes medidos, paso a paso verificado y trucos para dorar sin resecar.</text>

  <!-- Bottom Bar -->
  <rect x="104" y="488" width="66" height="66" rx="18" fill="#2f6b4f"/>
  <text x="137" y="532" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="900" fill="#ffffff">FS</text>
  <text x="192" y="518" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800" fill="#faf6f0">FrituraSaludable.com</text>
  <text x="192" y="548" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="600" fill="#a7f3d0">Guía Culinaria y Seguridad Alimentaria en Air Fryer</text>
</svg>
`;

async function main() {
  const ogOut = path.join(IMG_DIR, "og-default.webp");
  const recipeOut = path.join(IMG_DIR, "recipe-default.webp");

  await sharp(Buffer.from(ogSvg)).webp({ quality: 82 }).toFile(ogOut);
  await sharp(Buffer.from(recipeSvg)).webp({ quality: 82 }).toFile(recipeOut);

  const ogBytes = fs.statSync(ogOut).size;
  const recBytes = fs.statSync(recipeOut).size;
  console.log(`Generated ${path.relative(ROOT, ogOut)}: ${ogBytes} bytes`);
  console.log(`Generated ${path.relative(ROOT, recipeOut)}: ${recBytes} bytes`);

  if (ogBytes >= 45000 || recBytes >= 45000) {
    throw new Error(`Fallback image exceeds 45 KB limit: og=${ogBytes}, recipe=${recBytes}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
