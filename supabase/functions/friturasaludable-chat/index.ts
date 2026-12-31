import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sync-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SYNC_KEY = "friturasaludable-sync-2026";

const AMAZON_TAG_ES = "charlielingan-21";
const AMAZON_TAG_US = "charlielingan-20";
const AMAZON_PRODUCTS_ENDPOINT = `${SUPABASE_URL.replace(/\/+$/, "")}/functions/v1/amazon-products`;
const AMAZON_SEARCH_TIMEOUT_MS = 2200;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const SITE = "https://friturasaludable.com";
const ALLOWED_MODELS = ["gpt-4o-mini", "gpt-4o"];

interface ArticleRow {
  slug: string;
  title: string;
  category: string;
  category_name: string;
  url_path: string | null;
  excerpt: string | null;
  featured_image: string | null;
  read_time: string | null;
  search_text: string | null;
}

interface CuratedProduct {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  queryES: string;
  queryUS: string;
  categoryType: string;
  keywords: string[];
  basePriority: number;
}

interface AmazonCacheItem {
  asin?: string | null;
  title?: string | null;
  detail_page_url?: string | null;
  image_large_url?: string | null;
  image_medium_url?: string | null;
  price_display?: string | null;
  list_price_display?: string | null;
  savings_percentage?: number | null;
  in_stock?: boolean | null;
  is_out_of_stock?: boolean | null;
  availability_type?: string | null;
  fetched_at?: string | null;
}

interface RecommendedProductCard {
  id: string;
  asin: string | null;
  badge: string;
  title: string;
  subtitle: string;
  image_url: string | null;
  url: string;
  url_es: string;
  url_us: string;
  region: "ES" | "US";
  live: boolean;
  price_display: string | null;
  list_price_display: string | null;
  savings_percentage: number | null;
  in_stock: boolean | null;
  is_out_of_stock: boolean;
  fetched_at: string | null;
  cta_label: string;
}

const CURATED_PRODUCTS: CuratedProduct[] = [
  {
    id: "cosori-turboblaze",
    badge: "⭐ Mejor Calidad-Precio",
    title: "Cosori TurboBlaze 6 L con Motor DC Silencioso",
    subtitle: "5 velocidades de convección, 30 °C–230 °C y cesta cuadrada de gran aprovechamiento.",
    queryES: "Cosori TurboBlaze 6L freidora de aire",
    queryUS: "Cosori TurboBlaze 6qt Air Fryer",
    categoryType: "airfryer",
    keywords: [
      "cosori", "turboblaze", "6l", "6 litros", "5 litros", "silenciosa",
      "calidad precio", "3 personas", "4 personas", "familia", "mejor freidora",
      "comprar", "recomiend", "motor dc", "cuadrada",
    ],
    basePriority: 3,
  },
  {
    id: "ninja-dual-zone",
    badge: "🏆 Top Doble Cesta Familiar",
    title: "Ninja Foodi MAX Dual Zone 9.5 L (Sync Finish)",
    subtitle: "Dos cajones independientes de 4.75 L para proteína y guarnición sincronizados.",
    queryES: "Ninja Foodi MAX Dual Zone AF400EU 9.5L",
    queryUS: "Ninja Foodi DualZone Air Fryer DZ401 10qt",
    categoryType: "dual",
    keywords: [
      "ninja", "dual", "dual zone", "doble cesta", "doble cajon", "af400",
      "9.5", "10l", "xxl", "4 personas", "5 personas", "6 personas", "familia",
      "grande", "batch cooking", "sync", "flexdrawer", "horno",
    ],
    basePriority: 3,
  },
  {
    id: "philips-airfryer-xxl",
    badge: "🔥 Tecnología Rapid Air",
    title: "Philips Airfryer Serie 3000 / 5000 XL 6.2 L",
    subtitle: "Flujo Rapid Air en estrella para dorado uniforme y limpieza apta para lavavajillas.",
    queryES: "Philips Airfryer 6.2L freidora de aire",
    queryUS: "Philips Airfryer 6.2L XXL Rapid Air",
    categoryType: "airfryer",
    keywords: [
      "philips", "rapid air", "6.2", "xl", "xxl", "duradera", "marca",
      "4 personas", "familia", "crujiente", "comprar", "recomiend",
    ],
    basePriority: 2,
  },
  {
    id: "glass-air-fryer",
    badge: "🛡️ 100 % Libre de Teflón y PFAS",
    title: "Freidora de Aire con Cesta de Cristal Borosilicato",
    subtitle: "Cocción visible 360° sin recubrimientos sintéticos ni PTFE en contacto con los alimentos.",
    queryES: "freidora de aire cristal borosilicato sin teflon",
    queryUS: "glass basket air fryer non toxic pfas free",
    categoryType: "airfryer",
    keywords: [
      "cristal", "vidrio", "borosilicato", "teflon", "pfas", "pfoa", "ptfe",
      "toxicos", "sin teflon", "saludable", "inoxidable", "acero",
    ],
    basePriority: 1,
  },
  {
    id: "glass-oil-sprayer",
    badge: "💧 Imprescindible Anti-Rayas",
    title: "Pulverizador de Aceite de Vidrio Oscuro Sin Propelentes",
    subtitle: "Niebla fina de AOVE o aguacate sin lecitina ni gases que dañan el antiadherente.",
    queryES: "pulverizador aceite vidrio spray freidora de aire",
    queryUS: "glass olive oil sprayer bottle for air fryer",
    categoryType: "accessories",
    keywords: [
      "spray", "pulverizador", "aceite", "aove", "accesorio", "accesorios",
      "antiadherente", "limpiar", "limpieza", "resistencia", "molde", "papel",
    ],
    basePriority: 1,
  },
  {
    id: "instant-thermometer",
    badge: "🌡️ Punto Jugoso Garantizado",
    title: "Termómetro Digital de Cocina Lectura en 2–3 Segundos",
    subtitle: "Clava el punto seguro en pollo (74 °C), salmón (63 °C) y carnes sin resecar.",
    queryES: "termometro digital cocina lectura instantanea carne",
    queryUS: "instant read digital meat thermometer waterproof",
    categoryType: "thermometer",
    keywords: [
      "termometro", "temperatura", "pollo", "pechuga", "salmon", "pescado",
      "carne", "punto", "jugoso", "tiempo", "tiempos", "grados", "receta",
    ],
    basePriority: 1,
  },
  {
    id: "ceramic-pan-pfas-free",
    badge: "🌿 Cocina Sin Tóxicos",
    title: "Sartenes de Cerámica Natural y Acero Inoxidable Sin PFAS",
    subtitle: "Complemento libre de PTFE y PFOA para salteados, huevos y plancha saludable.",
    queryES: "sarten ceramica sin pfas pfoa induccion greenpan",
    queryUS: "pfas free ceramic frying pan non toxic induction",
    categoryType: "healthy",
    keywords: [
      "sarten", "sartenes", "ceramica", "greenpan", "olla", "ollas",
      "plancha", "induccion", "parrilla", "vaporera",
    ],
    basePriority: 0,
  },
];

const CURATED_BY_ID = new Map(CURATED_PRODUCTS.map((p) => [p.id, p]));

function buildAmazonSearchUrl(queryES: string, queryUS: string, region: "ES" | "US"): string {
  if (region === "ES") {
    return `https://www.amazon.es/s?k=${encodeURIComponent(queryES)}&tag=${AMAZON_TAG_ES}`;
  }
  return `https://www.amazon.com/s?k=${encodeURIComponent(queryUS || queryES)}&tag=${AMAZON_TAG_US}`;
}

function ensureTag(rawUrl: string | null | undefined, region: "ES" | "US"): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    u.searchParams.set("tag", region === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US);
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function calculateCostUsd(model: string, promptTokens: number, completionTokens: number): number {
  if (model.includes("mini")) {
    return Number((promptTokens * 0.00000015 + completionTokens * 0.0000006).toFixed(6));
  }
  return Number((promptTokens * 0.0000025 + completionTokens * 0.00001).toFixed(6));
}

const norm = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOPWORDS = new Set([
  "como", "cual", "cuales", "que", "donde", "cuando", "para", "con", "sin",
  "una", "uno", "los", "las", "del", "hola", "quiero", "puedo", "saber",
  "mejor", "mejores", "sobre", "este", "esta", "mas", "muy", "hay", "tiene",
  "guia", "freidora", "aire", "air", "fryer", "fritura", "saludable",
]);

let cache: { at: number; rows: ArticleRow[]; bySlug: Map<string, ArticleRow> } | null = null;

async function loadCatalog() {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000 && cache.rows.length > 0) return cache;
  const { data } = await supabase
    .from("friturasaludable_articles")
    .select("slug, title, category, category_name, url_path, excerpt, featured_image, read_time, search_text")
    .eq("active", true)
    .limit(1200);
  const rows = (data || []) as ArticleRow[];
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  cache = { at: Date.now(), rows, bySlug };
  return cache;
}

function searchArticles(rows: ArticleRow[], query: string, limit = 12): ArticleRow[] {
  const tokens = norm(query)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  if (tokens.length === 0) return rows.slice(0, 8);
  const scored = rows
    .map((r) => {
      const t = norm(r.title);
      const s = r.search_text || `${t} ${norm(r.category_name)} ${norm(r.excerpt || "")}`;
      let score = 0;
      for (const tok of tokens) {
        if (t.includes(tok)) score += 14;
        else if (s.includes(tok)) score += 5;
      }
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.r);
}

function selectCuratedProducts(
  userMessage: string,
  replyText: string,
  aiProductIds: string[]
): CuratedProduct[] {
  const picked: CuratedProduct[] = [];
  const seen = new Set<string>();

  for (const rawId of aiProductIds) {
    const p = CURATED_BY_ID.get(String(rawId || "").trim());
    if (p && !seen.has(p.id)) {
      picked.push(p);
      seen.add(p.id);
    }
  }

  const userNorm = norm(userMessage);
  const combinedNorm = norm(`${userMessage} ${replyText}`);

  const scored = CURATED_PRODUCTS.map((p) => {
    let score = 0;
    for (const kw of p.keywords) {
      const k = norm(kw);
      if (!k) continue;
      if (userNorm.includes(k)) score += 10;
      else if (combinedNorm.includes(k)) score += 4;
    }
    if (score > 0) score += p.basePriority;
    return { p, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  for (const { p } of scored) {
    if (picked.length >= 3) break;
    if (!seen.has(p.id)) {
      picked.push(p);
      seen.add(p.id);
    }
  }

  // If user asked about buying/air fryer generally and fewer than 2 matched, fill with top star models
  const hasAirFryerIntent =
    /freidora|air fryer|cosori|ninja|philips|cecotec|litros|personas|comprar|recomiend|mejor|modelo|doble cesta/.test(
      userNorm
    );
  if (hasAirFryerIntent && picked.length < 2) {
    for (const fallbackId of ["cosori-turboblaze", "ninja-dual-zone", "philips-airfryer-xxl"]) {
      if (picked.length >= 2) break;
      const p = CURATED_BY_ID.get(fallbackId);
      if (p && !seen.has(p.id)) {
        picked.push(p);
        seen.add(p.id);
      }
    }
  }

  return picked.slice(0, 3);
}

async function lookupLiveItemES(queryES: string): Promise<AmazonCacheItem | null> {
  const cleanKeywords = queryES.trim().slice(0, 140);
  if (!cleanKeywords) return null;
  const queryKey = `all:${cleanKeywords.toLowerCase()}`;
  const nowIso = new Date().toISOString();

  // 1. Check amazon_search_cache directly in Supabase
  try {
    const { data: searchCacheRow } = await supabase
      .from("amazon_search_cache")
      .select("items")
      .eq("country", "ES")
      .eq("query_key", queryKey)
      .eq("partner_tag", AMAZON_TAG_ES)
      .gt("expires_at", nowIso)
      .maybeSingle();

    if (searchCacheRow && Array.isArray(searchCacheRow.items) && searchCacheRow.items.length > 0) {
      const items = searchCacheRow.items as AmazonCacheItem[];
      const chosen =
        items.find((it) => it.in_stock && !it.is_out_of_stock && it.price_display) ||
        items.find((it) => it.in_stock && !it.is_out_of_stock) ||
        items[0];
      if (chosen?.asin) {
        // Check fresher row in amazon_products_cache if available
        const { data: prodRow } = await supabase
          .from("amazon_products_cache")
          .select(
            "asin,title,detail_page_url,image_large_url,image_medium_url,price_display,list_price_display,savings_percentage,availability_type,fetched_at"
          )
          .eq("country", "ES")
          .eq("partner_tag", AMAZON_TAG_ES)
          .eq("asin", chosen.asin)
          .gt("expires_at", nowIso)
          .maybeSingle();
        if (prodRow) {
          const avail = String(prodRow.availability_type || "").toUpperCase();
          const isOut =
            avail === "OUT_OF_STOCK" ||
            avail === "UNAVAILABLE" ||
            avail === "PREORDER_UNAVAILABLE";
          const inStock =
            !isOut &&
            (avail === "IN_STOCK" ||
              avail === "IN_STOCK_SCARCE" ||
              Boolean(prodRow.price_display));
          return {
            ...chosen,
            ...prodRow,
            in_stock: inStock,
            is_out_of_stock: isOut,
          };
        }
      }
      return chosen || null;
    }
  } catch {
    // Silent fallback to Edge Function call
  }

  // 2. Call amazon-products Edge Function (action: "search", country: "ES") with 2200ms timeout
  if (!SUPABASE_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AMAZON_SEARCH_TIMEOUT_MS);
  try {
    const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        action: "search",
        country: "ES",
        partner_tag: AMAZON_TAG_ES,
        keywords: cleanKeywords,
        limit: 3,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const results = Array.isArray(data?.results) ? (data.results as AmazonCacheItem[]) : [];
    if (results.length === 0) return null;
    return (
      results.find((it) => it.in_stock && !it.is_out_of_stock && it.price_display) ||
      results.find((it) => it.in_stock && !it.is_out_of_stock) ||
      results[0] ||
      null
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function enrichRecommendedProducts(
  selected: CuratedProduct[],
  region: "ES" | "US"
): Promise<RecommendedProductCard[]> {
  if (selected.length === 0) return [];

  return Promise.all(
    selected.map(async (prod): Promise<RecommendedProductCard> => {
      const urlEsFallback = buildAmazonSearchUrl(prod.queryES, prod.queryUS, "ES");
      const urlUsFallback = buildAmazonSearchUrl(prod.queryES, prod.queryUS, "US");

      if (region === "ES") {
        const liveItem = await lookupLiveItemES(prod.queryES);
        if (liveItem) {
          const taggedUrl = ensureTag(liveItem.detail_page_url, "ES") || urlEsFallback;
          const isOut = Boolean(liveItem.is_out_of_stock);
          const inStock = !isOut && Boolean(liveItem.in_stock ?? liveItem.price_display);
          const hasPrice = Boolean(liveItem.price_display);
          const imageUrl = liveItem.image_large_url || liveItem.image_medium_url || null;

          return {
            id: prod.id,
            asin: liveItem.asin || null,
            badge: prod.badge,
            title: prod.title,
            subtitle: prod.subtitle,
            image_url: imageUrl,
            url: taggedUrl,
            url_es: taggedUrl,
            url_us: urlUsFallback,
            region: "ES",
            live: Boolean(hasPrice || imageUrl),
            price_display: liveItem.price_display || null,
            list_price_display:
              liveItem.list_price_display && liveItem.list_price_display !== liveItem.price_display
                ? liveItem.list_price_display
                : null,
            savings_percentage:
              typeof liveItem.savings_percentage === "number" && liveItem.savings_percentage > 0
                ? liveItem.savings_percentage
                : null,
            in_stock: inStock,
            is_out_of_stock: isOut,
            fetched_at: liveItem.fetched_at || null,
            cta_label: "Ver oferta en Amazon.es ↗",
          };
        }
      }

      return {
        id: prod.id,
        asin: null,
        badge: prod.badge,
        title: prod.title,
        subtitle: prod.subtitle,
        image_url: null,
        url: region === "ES" ? urlEsFallback : urlUsFallback,
        url_es: urlEsFallback,
        url_us: urlUsFallback,
        region,
        live: false,
        price_display: null,
        list_price_display: null,
        savings_percentage: null,
        in_stock: null,
        is_out_of_stock: false,
        fetched_at: null,
        cta_label: region === "ES" ? "Ver en Amazon.es ↗" : "Ver en Amazon.com ↗",
      };
    })
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const mode = body.mode || (req.method === "GET" ? "config" : "chat");

    if (mode === "sync_articles") {
      if ((req.headers.get("x-sync-key") || "") !== SYNC_KEY) {
        return json({ error: "unauthorized" }, 401);
      }
      const rows = Array.isArray(body.articles) ? body.articles : [];
      if (rows.length > 0) {
        await supabase.from("friturasaludable_articles").upsert(rows, { onConflict: "slug" });
        cache = null;
      }
      return json({ ok: true, count: rows.length });
    }

    const { data: cfgRow } = await supabase
      .from("friturasaludable_chat_config")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    const config = cfgRow || {
      is_enabled: true,
      ai_model: "gpt-4o-mini",
      temperature: 0.4,
      max_messages_per_session: 25,
      daily_budget_usd: 5.0,
      welcome_message:
        "¡Hola! Soy el Asesor de Freidoras de Aire y Cocina Saludable IA de FrituraSaludable.com. Pregúntame qué freidora elegir por litros o marca, tiempos y temperaturas exactas en °C/°F, accesorios seguros sin tóxicos o cómo limpiar tu equipo.",
      custom_instructions: "",
    };

    const activeModel = ALLOWED_MODELS.includes(config.ai_model) ? config.ai_model : "gpt-4o-mini";

    if (mode === "config" || req.method === "GET") {
      return json({
        is_enabled: config.is_enabled,
        welcome_message: config.welcome_message,
        ai_model: activeModel,
        max_messages_per_session: config.max_messages_per_session,
      });
    }

    if (mode === "track_click") {
      const { session_id, visitor_id, article_slug, article_title, category, target_url, page_url } = body;
      if (target_url) {
        await supabase.from("friturasaludable_chat_clicks").insert({
          session_id: session_id || null,
          visitor_id: String(visitor_id || "anon").slice(0, 80),
          article_slug: article_slug ? String(article_slug).slice(0, 180) : null,
          article_title: article_title ? String(article_title).slice(0, 240) : null,
          category: category ? String(category).slice(0, 80) : null,
          target_url: String(target_url).slice(0, 500),
          page_url: page_url ? String(page_url).slice(0, 500) : null,
        });
        if (session_id) {
          const { data: sess } = await supabase
            .from("friturasaludable_chat_sessions")
            .select("clicks_count, clicked_urls")
            .eq("id", session_id)
            .maybeSingle();
          if (sess) {
            const urls = Array.isArray(sess.clicked_urls) ? sess.clicked_urls : [];
            if (!urls.includes(target_url)) urls.push(target_url);
            await supabase
              .from("friturasaludable_chat_sessions")
              .update({ clicks_count: (sess.clicks_count || 0) + 1, clicked_urls: urls })
              .eq("id", session_id);
          }
        }
      }
      return json({ success: true });
    }

    if (!config.is_enabled) {
      return json({
        reply: `El Asesor IA está en mantenimiento breve. Explora nuestras guías en [FrituraSaludable.com](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: ["Ver Mejores Freidoras de Aire"],
        disabled: true,
      });
    }

    const userMessage = String(body.message || "").trim().slice(0, 1000);
    if (!userMessage) return json({ error: "Mensaje vacío" }, 400);

    const region: "ES" | "US" =
      String(body.region || "ES").trim().toUpperCase() === "US" ? "US" : "ES";
    const visitorId = String(body.visitor_id || "fs-" + crypto.randomUUID().slice(0, 8)).slice(0, 80);
    const pageUrl = String(body.page_url || `${SITE}/`).slice(0, 500);
    const userAgent = String(body.user_agent || req.headers.get("user-agent") || "").slice(0, 300);
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    let sessionId: string | null = body.session_id || null;

    let existingSession: any = null;
    if (sessionId) {
      const { data: s } = await supabase
        .from("friturasaludable_chat_sessions")
        .select("*")
        .eq("id", sessionId)
        .maybeSingle();
      existingSession = s;
    }

    if (!existingSession) {
      const { data: created } = await supabase
        .from("friturasaludable_chat_sessions")
        .insert({
          visitor_id: visitorId,
          page_url: pageUrl,
          user_agent: userAgent,
          first_user_message: userMessage.slice(0, 250),
          last_user_message: userMessage.slice(0, 250),
          messages_count: 1,
          model_used: activeModel,
        })
        .select("*")
        .single();
      if (created) {
        existingSession = created;
        sessionId = created.id;
      }
    }

    if (sessionId) {
      await supabase.from("friturasaludable_chat_messages").insert({
        session_id: sessionId,
        role: "user",
        content: userMessage,
      });
    }

    const catalog = await loadCatalog();
    const candidates = searchArticles(catalog.rows, userMessage, 12);
    const candText = candidates
      .map((c) => `- slug: "${c.slug}" | título: "${c.title}" | categoría: ${c.category_name}`)
      .join("\n");

    const productsListText = CURATED_PRODUCTS.map(
      (p) => `- id: "${p.id}" | "${p.title}" (${p.badge})`
    ).join("\n");

    const systemPrompt = `Eres el Asesor Experto en Freidoras de Aire y Cocina Saludable de FrituraSaludable.com.
Responde SIEMPRE en español claro, práctico y riguroso (3 a 6 líneas concisas).
Especialidades: elección de freidora de aire por litros y comensales (2L a 10L XXL, Dual Zone, hornos air fryer), marcas (Cosori, Ninja, Cecotec, Philips, Xiaomi, Moulinex, Tefal, Instant Vortex, Oster, Gourmia), materiales libres de PFAS/teflón (vidrio borosilicato, cerámica, acero inox 304), tablas exactas de tiempos y temperaturas (°C y °F), aceites por punto de humo, pulverizadores sin propelentes, moldes de silicona, papel pergamino y limpieza de resistencia sin dañar el antiadherente.
Selecciona hasta 3 slugs exactos de la lista de artículos activos si realmente ayudan al usuario. Nunca inventes slugs.
Además, selecciona de 1 a 3 "recommended_product_ids" exactos del catálogo de equipamiento cuando el usuario pregunte por compra, modelos, marcas, litros, materiales sin tóxicos, recetas o accesorios. No inventes precios en el texto de la respuesta.
${config.custom_instructions ? "\nINSTRUCCIONES EXTRA:\n" + config.custom_instructions : ""}

ARTÍCULOS ACTIVOS EN FRITURASALUDABLE.COM:
${candText || "Sin coincidencias directas; responde con rigor culinario y recomienda explorar las categorías."}

CATÁLOGO CURADO DE PRODUCTOS AMAZON:
${productsListText}

Responde ÚNICAMENTE con un JSON válido:
{
  "reply": "Tu respuesta en español",
  "recommended_slugs": ["slug-exacto-1"],
  "recommended_product_ids": ["cosori-turboblaze"],
  "suggested_options": ["Pregunta corta 1", "Pregunta corta 2", "Pregunta corta 3"]
}`;

    const chatMessages: any[] = [{ role: "system", content: systemPrompt }];
    for (const h of history) {
      if (h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string") {
        chatMessages.push({ role: h.role, content: h.content.slice(0, 1200) });
      }
    }
    chatMessages.push({ role: "user", content: userMessage });

    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: activeModel,
        messages: chatMessages,
        temperature: Number(config.temperature) || 0.4,
        max_tokens: 800,
        response_format: { type: "json_object" },
      }),
    });

    if (!openaiRes.ok) throw new Error(`OpenAI HTTP ${openaiRes.status}`);
    const openaiData = await openaiRes.json();
    const rawContent = openaiData.choices?.[0]?.message?.content || "{}";
    let parsed: any = {};
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      parsed = { reply: rawContent, recommended_slugs: [], recommended_product_ids: [], suggested_options: [] };
    }

    const slugs: string[] = Array.isArray(parsed.recommended_slugs) ? parsed.recommended_slugs.slice(0, 3) : [];
    const recommendedArticles = slugs
      .map((s) => catalog.bySlug.get(s))
      .filter((r): r is ArticleRow => Boolean(r))
      .map((r) => ({
        slug: r.slug,
        title: r.title,
        category: r.category,
        categoryName: r.category_name,
        url: `${SITE}${r.url_path || `/${r.category}/${r.slug}/`}`,
        readTime: r.read_time || "6 min",
        excerpt: (r.excerpt || "").slice(0, 140),
      }));

    const aiProductIds: string[] = Array.isArray(parsed.recommended_product_ids)
      ? parsed.recommended_product_ids.map((id: unknown) => String(id || ""))
      : [];

    const suggestedOptions: string[] = Array.isArray(parsed.suggested_options)
      ? parsed.suggested_options.slice(0, 3).map((s: unknown) => String(s).slice(0, 72))
      : [];

    const replyText: string =
      parsed.reply || `Puedes explorar nuestras guías y tablas en [FrituraSaludable.com](${SITE}/).`;

    const selectedProducts = selectCuratedProducts(userMessage, replyText, aiProductIds);
    const recommendedProducts = await enrichRecommendedProducts(selectedProducts, region);

    const promptTokens = openaiData.usage?.prompt_tokens || 0;
    const completionTokens = openaiData.usage?.completion_tokens || 0;
    const totalTokens = openaiData.usage?.total_tokens || promptTokens + completionTokens;
    const costUsd = calculateCostUsd(activeModel, promptTokens, completionTokens);

    if (sessionId && existingSession) {
      await supabase.from("friturasaludable_chat_messages").insert({
        session_id: sessionId,
        role: "assistant",
        content: replyText,
        recommended_articles: recommendedArticles,
        recommended_products: recommendedProducts,
        suggested_options: suggestedOptions,
        model: activeModel,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: totalTokens,
        cost_usd: costUsd,
      });

      await supabase
        .from("friturasaludable_chat_sessions")
        .update({
          last_user_message: userMessage.slice(0, 250),
          messages_count: (existingSession.messages_count || 1) + 2,
          prompt_tokens: (existingSession.prompt_tokens || 0) + promptTokens,
          completion_tokens: (existingSession.completion_tokens || 0) + completionTokens,
          total_tokens: (existingSession.total_tokens || 0) + totalTokens,
          estimated_cost_usd: Number((Number(existingSession.estimated_cost_usd || 0) + costUsd).toFixed(6)),
          model_used: activeModel,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", sessionId);
    }

    await supabase.from("token_usage").insert({
      source: "friturasaludable.com",
      content_type: "ai_chat",
      model: activeModel,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      images_generated: 0,
      estimated_cost_usd: costUsd,
      slug: sessionId || visitorId,
    });

    return json({
      session_id: sessionId,
      reply: replyText,
      region,
      recommended_articles: recommendedArticles,
      recommended_products: recommendedProducts,
      suggested_options: suggestedOptions,
      model: activeModel,
    });
  } catch (err: any) {
    return json(
      {
        error: String(err?.message || err),
        reply: `Tuvimos un inconveniente momentáneo. Explora nuestras guías en [FrituraSaludable.com](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: ["Intentar de nuevo"],
      },
      500
    );
  }
});
