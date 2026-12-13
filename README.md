# FrituraSaludable.com — Next.js 16 + Vercel ISR

Migración depurada de WordPress a **Next.js 16 (App Router + ISR `revalidate = 86400`)** optimizada para SEO, Google AdSense y Amazon Afiliados.

## Arquitectura y Contenido
- **WordPress Depurado:** `681` URLs históricas auditadas (`48` intactas `200 OK`, `262` redirecciones `301` de 1 salto, `382` bajas `410 Gone` con `0` pérdida de tráfico, `118` artículos potenciados).
- **Artículos Nuevos (100 % en disco):** `1,600` artículos (`800` transaccionales + `800` informativos) repartidos en 8 silos temáticos, con **20 fotografías WebP `< 95 KB`** en los transaccionales insignia.
- **Bóveda ISR Progresiva ($0 USD, sin cron jobs):**
  - Día 1 (`2026-12-12`): `118` WP + `320` nuevos (`20%`) = **438 artículos activos**.
  - Goteo diario (`80%` = `1,280` en bóveda): `160` por ciclo de 30 días (`5–6/día` en Round-Robin) hasta `2027-08-09`.
  - Gestión CLI: `npm run vault status` / `npm run vault -- release --count 10`.
- **Herramienta Interactiva:** `/calculadora-freidora-de-aire/` (Conversor Horno → Air Fryer °C/°F + Selector de Litros).

## Monetización y Chat IA
- **Google AdSense:** Auto Ads (`ca-pub-1070738569472471`) en `<head>` (`src/app/layout.tsx`) y `public/ads.txt`.
- **Amazon Afiliados Geolocalizado:** `charlielingan-21` (`amazon.es`) y `charlielingan-20` (`amazon.com`).
- **Chat IA en Español:** Conectado a Supabase (`friturasaludable-chat`, modelo `gpt-4o-mini`) y al panel admin de `charlielingan.com`.

## Sitemap Oficial (Google Search Console)
- `https://friturasaludable.com/sitemap-index.xml`
