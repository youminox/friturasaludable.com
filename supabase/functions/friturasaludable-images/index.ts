import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-fs-token",
};

const STYLE =
  "Ultra-realistic editorial kitchen photography on a bright natural countertop in morning daylight, modern clean air fryer or culinary accessory, appetizing crispy golden healthy food, sharp focus on brushed stainless steel, glass, ceramic or silicone textures. Strictly no text, no digital screen numbers, no brand logos, no watermarks, no UI overlays.";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) throw new Error("OPENAI_API_KEY not set");

    const token = req.headers.get("x-fs-token") || "";
    if (token !== "friturasaludable-img-2026") {
      return json({ ok: false, error: "unauthorized" }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Server-side hard safety cap: max 20 generated images for friturasaludable.com
    const { count } = await supabase
      .from("token_usage")
      .select("id", { count: "exact", head: true })
      .eq("source", "friturasaludable.com")
      .eq("content_type", "ai_image");

    if ((count || 0) >= 20) {
      return json({ ok: false, error: "TOPE REMOTO ALCANZADO: 20 imágenes para friturasaludable.com" }, 403);
    }

    const { slug, prompt } = await req.json();
    if (!slug || !prompt || !/^[a-z0-9-]+$/.test(slug)) {
      throw new Error("slug (a-z0-9-) and prompt are required");
    }

    const fullPrompt = `${prompt}. ${STYLE}`;
    const r = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-image-2.5-flare",
        prompt: fullPrompt,
        size: "1536x1024",
        quality: "low",
        output_format: "webp",
        output_compression: 80,
        n: 1,
      }),
    });

    const j = await r.json();
    const b64 = j?.data?.[0]?.b64_json;
    if (!b64) {
      throw new Error(`gpt-image-2.5-flare: ${j?.error?.message || r.status}`);
    }

    await supabase.from("token_usage").insert({
      source: "friturasaludable.com",
      content_type: "ai_image",
      model: "gpt-image-2.5-flare",
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
      images_generated: 1,
      estimated_cost_usd: 0.015,
      slug,
    });

    return json({ ok: true, b64, model: "gpt-image-2.5-flare" });
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
