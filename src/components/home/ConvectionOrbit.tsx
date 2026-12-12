"use client";

import { useState } from "react";
import Link from "next/link";

const PILLARS = [
  {
    id: "litros",
    label: "Capacidad Real",
    metric: "2 L a 10 L+",
    title: "Elige por área útil de cesta, no solo por litros comerciales",
    body: "Una cesta cuadrada de 6 L aprovecha hasta un 22 % más superficie real para filetes, empanadas o patatas sin apilar que una cesta redonda de igual volumen.",
    href: "/freidoras-de-aire/",
    cta: "Comparar por litros",
  },
  {
    id: "materiales",
    label: "Sin PFAS / Teflón",
    metric: "Vidrio · Inox · Cerámica",
    title: "Materiales inertes seguros hasta 230 °C",
    body: "Analizamos modelos de vidrio borosilicato, acero inoxidable 304 y cerámica natural libres de PTFE, PFOA y BPA para cocinar sin migración térmica.",
    href: "/freidoras-de-aire/freidoras-de-aire-sin-teflon-ni-pfas/",
    cta: "Ver modelos sin PFAS",
  },
  {
    id: "doble",
    label: "Dual Zone",
    metric: "Sync Finish",
    title: "Dos temperaturas distintas terminando al mismo segundo",
    body: "Las freidoras de doble cesta y hornos air fryer de 12–25 L permiten asar proteína y guarnición en paralelo sin mezclar tiempos ni olores.",
    href: "/hornos-y-doble-cesta/",
    cta: "Explorar Doble Cesta",
  },
  {
    id: "aceite",
    label: "Pulverizado Exacto",
    metric: "1–2 sprays",
    title: "Aceite de oliva o aguacate en niebla fina sin propelentes",
    body: "Evita los sprays comerciales con lecitina de soja que generan película pegajosa en el antiadherente; un pulverizador de vidrio cuida tu cesta años.",
    href: "/accesorios/pulverizadores-aceite-vidrio-freidora-de-aire/",
    cta: "Ver mejores sprays",
  },
];

export default function ConvectionOrbit() {
  const [active, setActive] = useState(0);
  const cur = PILLARS[active];

  return (
    <section className="reveal mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#c84b21]">
              Anatomía de la Fritura Saludable
            </p>
            <h2 className="text-2xl font-black text-stone-900">
              Los 4 pilares técnicos del crujiente perfecto
            </h2>
            <div className="mt-2 space-y-2">
              {PILLARS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActive(i)}
                  className={`w-full text-left rounded-2xl border px-4 py-3 transition-all cursor-pointer ${
                    active === i
                      ? "bg-[#1c1917] text-white border-[#1c1917] translate-x-1"
                      : "bg-[#faf6f0] text-stone-800 border-[#e7dfd3] hover:border-[#c84b21]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">{p.label}</span>
                    <span className={`text-xs font-bold ${active === i ? "text-amber-300" : "text-[#2f6b4f]"}`}>
                      {p.metric}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#faf6f0] to-[#f3ece1] border border-[#e7dfd3] p-6 sm:p-8">
            <span className="inline-block rounded-full bg-[#e6f2ec] px-3 py-1 text-xs font-extrabold text-[#2f6b4f]">
              {cur.metric}
            </span>
            <h3 className="mt-3 text-xl sm:text-2xl font-black text-stone-900 leading-snug">
              {cur.title}
            </h3>
            <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              {cur.body}
            </p>
            <Link
              href={cur.href}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-4 py-2.5 text-sm font-bold text-white transition-colors"
            >
              <span>{cur.cta}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
