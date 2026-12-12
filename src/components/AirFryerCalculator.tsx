"use client";

import { useEffect, useMemo, useState } from "react";
import { buildAmazonSearchUrl, detectAmazonRegion, type AmazonStoreRegion } from "@/lib/amazon";

const FOOD_PROFILES = [
  { id: "carnes", label: "Carnes y Pollo", tempDeltaC: 20, timeFactor: 0.78, shakeNote: "Voltear a mitad de ciclo y verificar 74 °C en pollo / 63 °C en cerdo." },
  { id: "pescados", label: "Pescados y Mariscos", tempDeltaC: 15, timeFactor: 0.75, shakeNote: "Sin necesidad de voltear si tiene piel; 63 °C internos." },
  { id: "verduras", label: "Verduras y Patatas", tempDeltaC: 20, timeFactor: 0.76, shakeNote: "Agitar la cesta cada 6–7 minutos para dorado 360°." },
  { id: "reposteria", label: "Bizcochos y Panadería", tempDeltaC: 25, timeFactor: 0.80, shakeNote: "Bajar 25 °C evita que se tueste arriba y quede crudo dentro." },
  { id: "congelados", label: "Congelados / Precocinados", tempDeltaC: 15, timeFactor: 0.72, shakeNote: "Sin descongelar; agitar en el minuto 6." },
];

const HOUSEHOLD_PROFILES = [
  { people: 1, liters: "2.0 – 3.5 L", watts: "1200 – 1450 W", type: "Compacta de cesta única", qES: "freidora de aire compacta 3.5L cosori ninja", qUS: "compact air fryer 3qt 4qt cosori ninja" },
  { people: 2, liters: "3.8 – 4.7 L", watts: "1450 – 1600 W", type: "Cesta cuadrada mediana", qES: "Cosori Pro LE 4.7L freidora de aire", qUS: "Cosori Pro LE 5qt Air Fryer" },
  { people: 3, liters: "5.5 – 6.4 L", watts: "1700 – 1750 W", type: "Cesta amplia o doble resistencia", qES: "Cosori TurboBlaze 6L Dual Blaze 6.4L", qUS: "Cosori TurboBlaze 6qt Air Fryer" },
  { people: 4, liters: "6.5 – 8.5 L", watts: "1750 – 2470 W", type: "XXL o Doble Cesta Dual Zone", qES: "Ninja Foodi Dual Zone AF300EU Cosori Dual Zone", qUS: "Ninja Foodi DualZone Air Fryer 8qt" },
  { people: 5, liters: "9.0 – 10.5 L", watts: "2400 – 2800 W", type: "Doble Cesta XXL o FlexDrawer", qES: "Ninja Foodi MAX Dual Zone AF400EU 9.5L", qUS: "Ninja Foodi DualZone DZ401 10qt" },
  { people: 6, liters: "12 – 25 L", watts: "1800 – 2600 W", type: "Horno Freidora de Aire con bandejas", qES: "horno freidora de aire 22L 25L cosori ninja", qUS: "air fryer toaster oven 25qt stainless steel" },
];

export default function AirFryerCalculator({ compact = false }: { compact?: boolean }) {
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [ovenTemp, setOvenTemp] = useState<number>(200);
  const [ovenMin, setOvenMin] = useState<number>(30);
  const [foodId, setFoodId] = useState<string>("verduras");
  const [people, setPeople] = useState<number>(3);
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");

  useEffect(() => {
    setRegion(detectAmazonRegion());
  }, []);

  const food = FOOD_PROFILES.find((f) => f.id === foodId) || FOOD_PROFILES[2];

  const converted = useMemo(() => {
    const tempC = unit === "C" ? ovenTemp : Math.round(((ovenTemp - 32) * 5) / 9);
    const afTempC = Math.max(80, Math.min(230, Math.round((tempC - food.tempDeltaC) / 5) * 5));
    const afTempF = Math.round((afTempC * 9) / 5 + 32);
    const afMin = Math.max(3, Math.round(ovenMin * food.timeFactor));
    const checkMin = Math.max(2, Math.round(afMin * 0.5));
    return { afTempC, afTempF, afMin, checkMin };
  }, [ovenTemp, ovenMin, unit, food]);

  const household = HOUSEHOLD_PROFILES.find((h) => h.people === people) || HOUSEHOLD_PROFILES[2];
  const amazonUrl = buildAmazonSearchUrl(household.qES, household.qUS, region);

  return (
    <div className="rounded-3xl border border-[#e7dfd3] bg-white p-5 sm:p-7 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#efe7dc]">
        <div>
          <span className="inline-block rounded-full bg-[#e6f2ec] px-3 py-0.5 text-xs font-bold text-[#2f6b4f]">
            Herramienta Técnica Interactiva
          </span>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-black text-stone-900">
            Conversor Horno → Freidora de Aire y Selector de Litros
          </h2>
        </div>
        <div className="inline-flex rounded-full bg-[#f3ece1] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              if (unit !== "C") {
                setOvenTemp(Math.round(((ovenTemp - 32) * 5) / 9));
                setUnit("C");
              }
            }}
            className={`px-3 py-1 rounded-full cursor-pointer ${unit === "C" ? "bg-[#c84b21] text-white" : "text-stone-700"}`}
          >
            °C (Europa / Latam)
          </button>
          <button
            type="button"
            onClick={() => {
              if (unit !== "F") {
                setOvenTemp(Math.round((ovenTemp * 9) / 5 + 32));
                setUnit("F");
              }
            }}
            className={`px-3 py-1 rounded-full cursor-pointer ${unit === "F" ? "bg-[#c84b21] text-white" : "text-stone-700"}`}
          >
            °F (USA)
          </button>
        </div>
      </div>

      <div className={`mt-6 grid grid-cols-1 ${compact ? "lg:grid-cols-2" : "md:grid-cols-2"} gap-6`}>
        {/* Converter panel */}
        <div className="rounded-2xl bg-[#faf6f0] p-5 border border-[#efe7dc]">
          <h3 className="text-base font-extrabold text-stone-900 mb-4">
            1. Convierte tu receta de Horno a Air Fryer
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-stone-600 mb-1.5">
                Tipo de alimento
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOOD_PROFILES.map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => setFoodId(fp.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                      foodId === fp.id
                        ? "bg-[#c84b21] text-white border-[#c84b21]"
                        : "bg-white text-stone-700 border-[#e7dfd3] hover:border-[#c84b21]"
                    }`}
                  >
                    {fp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Horno ({unit === "C" ? "°C" : "°F"}): <strong>{ovenTemp}°{unit}</strong>
                </label>
                <input
                  type="range"
                  min={unit === "C" ? 120 : 250}
                  max={unit === "C" ? 240 : 465}
                  step={5}
                  value={ovenTemp}
                  onChange={(e) => setOvenTemp(Number(e.target.value))}
                  className="w-full accent-[#c84b21]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Tiempo Horno: <strong>{ovenMin} min</strong>
                </label>
                <input
                  type="range"
                  min={5}
                  max={90}
                  step={1}
                  value={ovenMin}
                  onChange={(e) => setOvenMin(Number(e.target.value))}
                  className="w-full accent-[#c84b21]"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#1c1917] p-4 text-white">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Ajuste Recomendado en Freidora de Aire
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-stone-800/90 p-2.5">
                  <span className="block text-lg sm:text-xl font-black text-amber-300">
                    {converted.afTempC} °C
                  </span>
                  <span className="text-[11px] text-stone-300">{converted.afTempF} °F</span>
                </div>
                <div className="rounded-lg bg-stone-800/90 p-2.5">
                  <span className="block text-lg sm:text-xl font-black text-emerald-300">
                    {converted.afMin} min
                  </span>
                  <span className="text-[11px] text-stone-300">Ciclo total</span>
                </div>
                <div className="rounded-lg bg-stone-800/90 p-2.5">
                  <span className="block text-lg sm:text-xl font-black text-white">
                    Min {converted.checkMin}
                  </span>
                  <span className="text-[11px] text-stone-300">Volteo / Chequeo</span>
                </div>
              </div>
              <p className="mt-3 text-xs text-stone-300 leading-relaxed">
                <strong>Nota técnica:</strong> {food.shakeNote}
              </p>
            </div>
          </div>
        </div>

        {/* Capacity selector */}
        <div className="rounded-2xl bg-[#faf6f0] p-5 border border-[#efe7dc] flex flex-col justify-between">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 mb-4">
              2. Selector de Capacidad en Litros por Comensales
            </h3>
            <label className="block text-xs font-bold uppercase tracking-wide text-stone-600 mb-2">
              ¿Para cuántas personas cocinas habitualmente?
            </label>
            <div className="grid grid-cols-6 gap-1.5 mb-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPeople(n)}
                  className={`rounded-xl py-2.5 text-sm font-black border transition-colors cursor-pointer ${
                    people === n
                      ? "bg-[#2f6b4f] text-white border-[#2f6b4f]"
                      : "bg-white text-stone-800 border-[#e7dfd3] hover:border-[#2f6b4f]"
                  }`}
                >
                  {n === 6 ? "6+" : n}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-white border border-[#e7dfd3] p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">Capacidad recomendada:</span>
                <strong className="text-[#c84b21] text-base">{household.liters}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Potencia óptima:</span>
                <strong className="text-stone-900">{household.watts}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Formato ideal:</span>
                <strong className="text-[#2f6b4f] text-right">{household.type}</strong>
              </div>
            </div>
          </div>

          <a
            href={amazonUrl}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-4 py-3 text-sm font-extrabold text-white transition-colors"
          >
            <span>Ver freidoras de {household.liters} en {region === "ES" ? "Amazon.es" : "Amazon.com"} ↗</span>
          </a>
        </div>
      </div>
    </div>
  );
}
