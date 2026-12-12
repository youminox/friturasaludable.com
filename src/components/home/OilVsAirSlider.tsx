"use client";

import { useState } from "react";

export default function OilVsAirSlider() {
  const [pct, setPct] = useState(50);

  return (
    <section className="reveal mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="rounded-3xl border border-[#e7dfd3] bg-[#1c1917] p-6 sm:p-8 text-white">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Comparativa Real de Cocción (500 g de Patatas Frescas)
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black">
              Fritura en Aceite Profundo vs Convección Air Fryer
            </h2>
          </div>
          <label className="text-xs text-stone-300 flex items-center gap-3">
            <span>Desliza para comparar</span>
            <input
              type="range"
              min={0}
              max={100}
              value={pct}
              onChange={(e) => setPct(Number(e.target.value))}
              className="w-36 accent-amber-400"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className="rounded-2xl border border-stone-700 bg-stone-900/90 p-5 transition-opacity"
            style={{ opacity: 0.55 + ((100 - pct) / 100) * 0.45 }}
          >
            <span className="inline-block rounded-full bg-red-500/20 px-3 py-0.5 text-xs font-bold text-red-300">
              Fritura Tradicional por Inmersión
            </span>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-300">
              <li>• Aceite necesario: <strong className="text-white">1.5 a 2 litros</strong> (absorción ~75 ml)</li>
              <li>• Calorías añadidas por grasa: <strong className="text-red-300">+650 kcal aprox.</strong></li>
              <li>• Olores y salpicaduras: <strong className="text-white">Altos + gestión de aceite usado</strong></li>
              <li>• Riesgo de oxidación si se reutiliza el aceite varias veces.</li>
            </ul>
          </div>

          <div
            className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-5 transition-opacity"
            style={{ opacity: 0.55 + (pct / 100) * 0.45 }}
          >
            <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-bold text-emerald-300">
              Freidora de Aire (Convección 195 °C)
            </span>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-200">
              <li>• Aceite necesario: <strong className="text-emerald-300">1 cucharadita (5 ml en spray AOVE)</strong></li>
              <li>• Calorías añadidas por grasa: <strong className="text-emerald-300">~45 kcal (-80 % grasa)</strong></li>
              <li>• Limpieza: <strong className="text-white">Cesta lavable en 2 minutos, sin humos</strong></li>
              <li>• Consumo eléctrico real: <strong className="text-amber-300">~0.42 kWh</strong> (la mitad que un horno).</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
