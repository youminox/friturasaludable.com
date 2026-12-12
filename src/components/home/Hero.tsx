import Link from "next/link";
import SplitHeading from "@/components/SplitHeading";
import OpenChatButton from "@/components/OpenChatButton";

export default function Hero({ activeCount }: { activeCount: number }) {
  return (
    <section className="relative overflow-hidden border-b border-[#e7dfd3] bg-gradient-to-b from-[#f3ece1] via-[#faf6f0] to-[#faf6f0]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#e7dfd3] bg-white px-3.5 py-1.5 text-xs font-bold text-[#2f6b4f] shadow-sm mb-4">
              <span>🔥 Cocina por Convección 360°</span>
              <span className="text-stone-300">•</span>
              <span>{activeCount} guías y tablas activas hoy</span>
            </div>

            <SplitHeading
              as="h1"
              text="Fritura Saludable: Freidoras de Aire Sin Tóxicos, Tiempos Exactos y Comparativas Reales"
              className="text-3xl sm:text-5xl font-black tracking-tight text-stone-900 leading-[1.1]"
            />

            <p className="mt-5 text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
              Elige la freidora de aire adecuada según litros reales, potencia en vatios y materiales
              libres de PFAS/teflón (vidrio borosilicato, cerámica y acero inoxidable), domina las
              tablas en °C/°F y logra texturas crujientes reduciendo hasta un 80 % la grasa añadida.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/freidoras-de-aire/mejores-freidoras-de-aire/"
                className="inline-flex items-center gap-2 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors"
              >
                <span>Ver Mejores Freidoras</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/calculadora-freidora-de-aire/"
                className="inline-flex items-center gap-2 rounded-xl border border-[#d6c9b8] bg-white hover:border-[#c84b21] px-5 py-3.5 text-sm font-extrabold text-stone-900 transition-colors"
              >
                <span>⏱️ Calculadora Horno → Air Fryer</span>
              </Link>
              <OpenChatButton label="Asesor IA Gratis" />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#e7dfd3] bg-[#1c1917] p-6 text-white shadow-xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                Referencia Rápida de Cocina Saludable
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-stone-800/80 p-4">
                  <span className="block text-2xl font-black text-amber-300">-80 %</span>
                  <span className="text-xs text-stone-300">Menos aceite vs fritura profunda</span>
                </div>
                <div className="rounded-2xl bg-stone-800/80 p-4">
                  <span className="block text-2xl font-black text-emerald-300">−20 °C</span>
                  <span className="text-xs text-stone-300">Regla de conversión desde horno</span>
                </div>
                <div className="rounded-2xl bg-stone-800/80 p-4">
                  <span className="block text-2xl font-black text-white">0.45 kWh</span>
                  <span className="text-xs text-stone-300">Consumo medio en 20 minutos</span>
                </div>
                <div className="rounded-2xl bg-stone-800/80 p-4">
                  <span className="block text-2xl font-black text-amber-300">Sin PFAS</span>
                  <span className="text-xs text-stone-300">Vidrio, acero 304 y cerámica</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-stone-800 flex items-center justify-between text-xs text-stone-300">
                <span>Tiendas geolocalizadas: Amazon.es y Amazon.com</span>
                <Link href="/freidoras-de-aire/" className="font-bold text-amber-400 hover:underline">
                  Explorar →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
