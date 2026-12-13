"use client";

import { useEffect, useState } from "react";
import {
  buildAmazonSearchUrl,
  detectAmazonRegion,
  type AmazonStoreRegion,
} from "@/lib/amazon";

export interface AffiliateProductItem {
  name: string;
  badge?: string;
  queryES: string;
  queryUS: string;
  specs?: Record<string, string>;
  idealFor?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
}

export default function AmazonAffiliateBox({
  products,
  heading = "Modelos y Equipamiento Recomendado en Amazon",
  variant = "full",
}: {
  products: AffiliateProductItem[];
  heading?: string;
  variant?: "full" | "compact";
}) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");

  useEffect(() => {
    setRegion(detectAmazonRegion());
  }, []);

  if (!products || products.length === 0) return null;

  if (variant === "compact") {
    return (
      <section
        aria-label="Equipamiento recomendado en Amazon"
        className="my-6 rounded-2xl border border-[#e7dfd3] bg-gradient-to-r from-[#faf6f0] to-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#2f6b4f]">
            {heading}
          </p>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#f3ece1] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setRegion("ES")}
              className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                region === "ES" ? "bg-[#c84b21] text-white" : "text-stone-700 hover:text-stone-900"
              }`}
            >
              🇪🇸 Amazon.es
            </button>
            <button
              type="button"
              onClick={() => setRegion("US")}
              className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                region === "US" ? "bg-[#c84b21] text-white" : "text-stone-700 hover:text-stone-900"
              }`}
            >
              🌎 Amazon.com
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {products.slice(0, 2).map((p, idx) => {
            const url = buildAmazonSearchUrl(p.queryES, p.queryUS, region);
            return (
              <div
                key={`${p.name}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e7dfd3] bg-white px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  {p.badge && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-[#2f6b4f]">
                      {p.badge}
                    </span>
                  )}
                  <p className="text-xs sm:text-sm font-extrabold text-stone-900 truncate">
                    {p.name}
                  </p>
                  {p.idealFor && (
                    <p className="text-[11px] text-stone-600 truncate">{p.idealFor}</p>
                  )}
                </div>
                <a
                  href={url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="shrink-0 rounded-lg bg-[#c84b21] hover:bg-[#9a3412] px-3 py-2 text-xs font-bold text-white transition-colors"
                >
                  Ver en Amazon ↗
                </a>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Recomendaciones en Amazon"
      className="my-8 rounded-2xl border border-[#e7dfd3] bg-gradient-to-b from-white to-[#faf6f0] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#e7dfd3]">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2f6b4f]">
            Selección Técnica Verificada
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 mt-0.5">{heading}</h2>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-[#f3ece1] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setRegion("ES")}
            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
              region === "ES" ? "bg-[#c84b21] text-white" : "text-stone-700 hover:text-stone-900"
            }`}
          >
            🇪🇸 Amazon.es
          </button>
          <button
            type="button"
            onClick={() => setRegion("US")}
            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
              region === "US" ? "bg-[#c84b21] text-white" : "text-stone-700 hover:text-stone-900"
            }`}
          >
            🌎 Amazon.com
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((p, idx) => {
          const url = buildAmazonSearchUrl(p.queryES, p.queryUS, region);
          return (
            <div
              key={`${p.name}-${idx}`}
              className="flex flex-col justify-between rounded-xl border border-[#e7dfd3] bg-white p-4 card-lift"
            >
              <div>
                {p.badge && (
                  <span className="inline-block mb-2 rounded-full bg-[#e6f2ec] px-2.5 py-0.5 text-[11px] font-bold text-[#2f6b4f]">
                    {p.badge}
                  </span>
                )}
                <h3 className="text-base font-extrabold text-stone-900 leading-snug">{p.name}</h3>
                {p.idealFor && (
                  <p className="mt-1.5 text-xs font-medium text-stone-600">
                    <strong className="text-stone-800">Ideal para:</strong> {p.idealFor}
                  </p>
                )}
                {p.summary && (
                  <p className="mt-2 text-sm text-stone-700 leading-relaxed">{p.summary}</p>
                )}

                {p.specs && Object.keys(p.specs).length > 0 && (
                  <dl className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-[#faf6f0] p-2.5 text-xs">
                    {Object.entries(p.specs).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-stone-500 font-medium">{k}</dt>
                        <dd className="text-stone-900 font-bold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {((p.pros && p.pros.length > 0) || (p.cons && p.cons.length > 0)) && (
                  <div className="mt-3 space-y-1 text-xs">
                    {p.pros?.slice(0, 2).map((pro) => (
                      <p key={pro} className="text-[#2f6b4f]">
                        ✓ {pro}
                      </p>
                    ))}
                    {p.cons?.slice(0, 1).map((con) => (
                      <p key={con} className="text-stone-500">
                        • A tener en cuenta: {con}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <a
                href={url}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-4 py-2.5 text-sm font-bold text-white transition-colors"
              >
                <span>Ver precio en {region === "ES" ? "Amazon España" : "Amazon USA"}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-[11px] text-stone-500 leading-relaxed">
        Como Afiliado de Amazon, FrituraSaludable.com obtiene ingresos por las compras adscritas que cumplen los requisitos aplicables, sin coste adicional para ti.
      </p>
    </section>
  );
}
