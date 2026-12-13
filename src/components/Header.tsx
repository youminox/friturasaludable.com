import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import SearchModal from "@/components/SearchModal";

const NAV_ITEMS = [
  { href: "/freidoras-de-aire/", label: "Freidoras" },
  { href: "/hornos-y-doble-cesta/", label: "Doble Cesta y Hornos" },
  { href: "/comparativas/", label: "Comparativas" },
  { href: "/accesorios/", label: "Accesorios" },
  { href: "/guias-y-tiempos/", label: "Tiempos °C/°F" },
  { href: "/recetas/", label: "Recetas" },
  { href: "/calculadora-freidora-de-aire/", label: "Calculadora" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e7dfd3] bg-[#faf6f0]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#c84b21] to-[#d97706] text-white font-black text-base shadow-sm">
            FS
          </span>
          <div className="leading-tight">
            <span className="block text-base sm:text-lg font-black tracking-tight text-stone-900 group-hover:text-[#c84b21] transition-colors">
              {SITE_NAME}
            </span>
            <span className="block text-[11px] font-semibold text-[#2f6b4f]">
              Freidoras de Aire &amp; Cocina Sin Tóxicos
            </span>
          </div>
        </Link>

        <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-[#f3ece1] hover:text-[#c84b21] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <SearchModal />
          <Link
            href="/calculadora-freidora-de-aire/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-white transition-colors"
          >
            <span>⏱️ Conversor °C/°F</span>
          </Link>
        </div>
      </div>

      {/* Compact mobile horizontal nav bar */}
      <nav
        aria-label="Categorías móvil"
        className="flex lg:hidden items-center gap-2 overflow-x-auto border-t border-[#efe7dc] px-4 py-2 text-xs font-semibold text-stone-700"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="shrink-0 rounded-full bg-white border border-[#e7dfd3] px-3 py-1 hover:border-[#c84b21] hover:text-[#c84b21]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
