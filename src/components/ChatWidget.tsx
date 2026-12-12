"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  CHAT_DEFAULT_WELCOME,
  CHAT_ENDPOINT,
  CHAT_STARTER_OPTIONS,
} from "@/lib/chat-constants";

interface RecommendedArticle {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  readTime: string;
  excerpt: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  recommended?: RecommendedArticle[];
  options?: string[];
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content: CHAT_DEFAULT_WELCOME,
      options: CHAT_STARTER_OPTIONS,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const visitorIdRef = useRef<string>("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("fs_chat_vid");
      if (stored) {
        visitorIdRef.current = stored;
      } else {
        const vid = `fs-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem("fs_chat_vid", vid);
        visitorIdRef.current = vid;
      }
    } catch {
      visitorIdRef.current = `fs-${Date.now().toString(36)}`;
    }

    fetch(CHAT_ENDPOINT)
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg && cfg.is_enabled === false) setEnabled(false);
        if (cfg?.welcome_message) {
          setMessages([
            {
              role: "assistant",
              content: cfg.welcome_message,
              options: CHAT_STARTER_OPTIONS,
            },
          ]);
        }
      })
      .catch(() => {});

    const onOpen = () => setOpen(true);
    window.addEventListener("open-fs-chat", onOpen);
    return () => window.removeEventListener("open-fs-chat", onOpen);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  if (!enabled) return null;

  const trackClick = (art: RecommendedArticle) => {
    fetch(CHAT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "track_click",
        session_id: sessionId,
        visitor_id: visitorIdRef.current,
        article_slug: art.slug,
        article_title: art.title,
        category: art.category,
        target_url: art.url,
        page_url: window.location.href,
      }),
    }).catch(() => {});
  };

  const sendText = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    const nextHistory = [...messages, { role: "user" as const, content: clean }];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          session_id: sessionId,
          visitor_id: visitorIdRef.current,
          page_url: window.location.href,
          message: clean,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (data.session_id) setSessionId(data.session_id);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "Consulta nuestras guías en FrituraSaludable.com.",
          recommended: data.recommended_articles || [],
          options: data.suggested_options || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Hubo un problema temporal de conexión. Inténtalo de nuevo en unos segundos.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir Asesor de Freidoras de Aire IA"
          className="flex items-center gap-2 rounded-full bg-[#c84b21] hover:bg-[#9a3412] px-4 py-3 text-sm font-extrabold text-white shadow-xl transition-transform hover:scale-105 cursor-pointer"
        >
          <span aria-hidden="true">🍳</span>
          <span className="hidden sm:inline">Asesor Air Fryer IA</span>
        </button>
      ) : (
        <div className="flex h-[510px] w-[min(92vw,375px)] flex-col overflow-hidden rounded-2xl border border-[#e7dfd3] bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#1c1917] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-extrabold leading-tight">Asesor Air Fryer IA</p>
              <p className="text-[11px] text-amber-300">Tiempos °C/°F · Litros · Sin PFAS</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="rounded-lg px-2 py-1 text-stone-300 hover:bg-stone-800 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#faf6f0] p-3.5 text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#c84b21] text-white"
                      : "bg-white text-stone-800 border border-[#e7dfd3]"
                  }`}
                >
                  {m.content}
                </div>

                {m.recommended && m.recommended.length > 0 && (
                  <div className="mt-2 w-[90%] space-y-1.5">
                    {m.recommended.map((art) => (
                      <a
                        key={art.slug}
                        href={art.url}
                        onClick={() => trackClick(art)}
                        className="block rounded-xl border border-[#e7dfd3] bg-white p-2.5 text-xs hover:border-[#c84b21] transition-colors"
                      >
                        <span className="block font-bold text-[#2f6b4f]">{art.categoryName}</span>
                        <span className="block font-extrabold text-stone-900 mt-0.5">{art.title}</span>
                      </a>
                    ))}
                  </div>
                )}

                {m.options && m.options.length > 0 && idx === messages.length - 1 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => sendText(opt)}
                        className="rounded-full border border-[#d6c9b8] bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-[#c84b21] hover:text-[#c84b21] cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="inline-block rounded-xl bg-white border border-[#e7dfd3] px-3 py-2 text-xs text-stone-500">
                Calculando recomendación...
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-[#e7dfd3] bg-white p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta litros, marcas o tiempos °C..."
              className="flex-1 rounded-xl border border-[#e7dfd3] bg-[#faf6f0] px-3 py-2 text-sm text-stone-900 outline-none focus:border-[#c84b21]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-[#c84b21] hover:bg-[#9a3412] disabled:opacity-50 px-3.5 py-2 text-sm font-bold text-white cursor-pointer"
            >
              Enviar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
