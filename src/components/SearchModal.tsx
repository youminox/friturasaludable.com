"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

interface SearchResultItem {
  path: string;
  title: string;
  categoryName: string;
  type: "informational" | "transactional";
  readingMinutes: number;
  excerpt: string;
}

const QUICK_CHIPS = [
  "Sin PFAS",
  "Doble Cesta",
  "Patatas / Papas",
  "Camarones",
  "Gyozas",
  "Cosori vs Ninja",
];

export default function SearchModal() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search/?q=${encodeURIComponent(query.trim())}`, {
          signal: ctrl.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setResults(Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setLoading(false);
      }
    }, 160);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [open, query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar recetas, tiempos y comparativas"
        className="inline-flex items-center gap-2 rounded-xl border border-[#e7dfd3] bg-white hover:border-[#c84b21] hover:text-[#c84b21] px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-stone-700 transition-colors cursor-pointer"
      >
        <span aria-hidden="true">🔍</span>
        <span className="hidden sm:inline">Buscar</span>
        <kbd className="hidden xl:inline-block rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-bold text-stone-500">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buscador de Fritura Saludable"
          className="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/60 p-4 pt-14 sm:pt-20 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#e7dfd3] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[#e7dfd3] px-4 py-3.5">
              <span aria-hidden="true" className="text-lg">
                🔍
              </span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Busca alimentos, °C, marcas (Cosori, Ninja, camarones, sin PFAS)..."
                className="w-full bg-transparent text-sm sm:text-base font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-stone-200 px-2 py-1 text-xs font-bold text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#f0e9de] bg-[#faf6f0] px-4 py-2.5">
              <span className="text-[11px] font-bold text-stone-500 mr-1">Popular:</span>
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="rounded-full border border-[#e7dfd3] bg-white hover:border-[#c84b21] hover:text-[#c84b21] px-2.5 py-0.5 text-xs font-semibold text-stone-700 transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3">
              {loading && results.length === 0 ? (
                <p className="py-8 text-center text-sm text-stone-500">Buscando guías activas...</p>
              ) : results.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-bold text-stone-800">
                    No encontramos resultados exactos para &ldquo;{query}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Prueba con el nombre del alimento, marca o usa la calculadora °C/°F.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#f0e9de]">
                  {results.map((item) => (
                    <li key={item.path}>
                      <Link
                        href={item.path}
                        onClick={() => setOpen(false)}
                        className="block rounded-xl px-3 py-2.5 hover:bg-[#faf6f0] transition-colors"
                      >
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <span className="rounded-full bg-[#f3ece1] px-2 py-0.5 text-[#9a3412]">
                            {item.categoryName}
                          </span>
                          <span className="text-[#2f6b4f]">
                            {item.type === "transactional" ? "Comparativa" : "Guía / Receta"}
                          </span>
                          <span className="text-stone-400">· {item.readingMinutes} min</span>
                        </div>
                        <p className="mt-1 text-sm font-extrabold text-stone-900 leading-snug">
                          {item.title}
                        </p>
                        {item.excerpt && (
                          <p className="mt-0.5 text-xs text-stone-600 line-clamp-1">
                            {item.excerpt}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#e7dfd3] bg-[#faf6f0] px-4 py-2.5 text-xs">
              <span className="text-stone-500">
                Sinónimos España y Latam activos (papas/patatas, camarones/langostinos)
              </span>
              <Link
                href="/calculadora-freidora-de-aire/"
                onClick={() => setOpen(false)}
                className="font-bold text-[#c84b21] hover:underline"
              >
                ⏱️ Abrir Calculadora °C/°F →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
