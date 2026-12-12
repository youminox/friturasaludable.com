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
    .replace(/[^a-z0-9\s-]/g, " ")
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
        suggested_options: ["Ver Mejores Freidoras de Aire"],
        disabled: true,
      });
    }

    const userMessage = String(body.message || "").trim().slice(0, 1000);
    if (!userMessage) return json({ error: "Mensaje vacío" }, 400);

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

    const systemPrompt = `Eres el Asesor Experto en Freidoras de Aire y Cocina Saludable de FrituraSaludable.com.
Responde SIEMPRE en español claro, práctico y riguroso (3 a 6 líneas concisas).
Especialidades: elección de freidora de aire por litros y comensales (2L a 10L XXL, Dual Zone, hornos air fryer), marcas (Cosori, Ninja, Cecotec, Philips, Xiaomi, Moulinex, Tefal, Instant Vortex, Oster, Gourmia), materiales libres de PFAS/teflón (vidrio borosilicato, cerámica, acero inox 304), tablas exactas de tiempos y temperaturas (°C y °F), aceites por punto de humo, pulverizadores sin propelentes, moldes de silicona, papel pergamino y limpieza de resistencia sin dañar el antiadherente.
Selecciona hasta 3 slugs exactos de la lista de artículos activos si realmente ayudan al usuario. Nunca inventes slugs.
${config.custom_instructions ? "\nINSTRUCCIONES EXTRA:\n" + config.custom_instructions : ""}

ARTÍCULOS ACTIVOS EN FRITURASALUDABLE.COM:
${candText || "Sin coincidencias directas; responde con rigor culinario y recomienda explorar las categorías."}

Responde ÚNICAMENTE con un JSON válido:
{
  "reply": "Tu respuesta en español",
  "recommended_slugs": ["slug-exacto-1"],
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
      parsed = { reply: rawContent, recommended_slugs: [], suggested_options: [] };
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

    const suggestedOptions: string[] = Array.isArray(parsed.suggested_options)
      ? parsed.suggested_options.slice(0, 3).map((s: unknown) => String(s).slice(0, 72))
      : [];

    const replyText: string =
      parsed.reply || `Puedes explorar nuestras guías y tablas en [FrituraSaludable.com](${SITE}/).`;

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
      recommended_articles: recommendedArticles,
      suggested_options: suggestedOptions,
      model: activeModel,
    });
  } catch (err: any) {
    return json(
      {
        error: String(err?.message || err),
        reply: `Tuvimos un inconveniente momentáneo. Explora nuestras guías en [FrituraSaludable.com](${SITE}/).`,
        recommended_articles: [],
        suggested_options: ["Intentar de nuevo"],
      },
      500
    );
  }
});
