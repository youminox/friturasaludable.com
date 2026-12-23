import Link from "next/link";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_NAME } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[#e7dfd3] bg-[#1c1917] text-stone-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <p className="text-lg font-black text-white">{SITE_NAME}</p>
          <p className="mt-2 text-sm text-stone-400 leading-relaxed">
            Guías técnicas independientes sobre freidoras de aire, materiales libres de PFAS/teflón,
            tablas de tiempos y temperaturas °C/°F y recetas crujientes saludables.
          </p>
          <p className="mt-3 text-xs text-stone-300 leading-relaxed">
            Esta web es Propiedad de{" "}
            <Link
              href="/carlos-eden-lingan-borja/"
              className="font-semibold text-amber-400 underline underline-offset-2 hover:text-amber-300"
            >
              CARLOS EDEN LINGAN BORJA
            </Link>
            . {OWNER_LOCATION} ·{" "}
            <a href={`mailto:${OWNER_EMAIL}`} className="underline hover:text-white">
              {OWNER_EMAIL}
            </a>
          </p>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Guías de Compra
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/freidoras-de-aire/" className="hover:text-white">Freidoras de Aire</Link></li>
            <li><Link href="/hornos-y-doble-cesta/" className="hover:text-white">Hornos y Doble Cesta</Link></li>
            <li><Link href="/comparativas/" className="hover:text-white">Comparativas y Marcas</Link></li>
            <li><Link href="/accesorios/" className="hover:text-white">Accesorios y Sprays</Link></li>
            <li><Link href="/coccion-saludable/" className="hover:text-white">Cocción Sin Tóxicos</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Tiempos, Recetas y Uso
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/guias-y-tiempos/" className="hover:text-white">Tablas de Tiempos °C/°F</Link></li>
            <li><Link href="/limpieza-y-mantenimiento/" className="hover:text-white">Limpieza y Averías</Link></li>
            <li><Link href="/recetas/" className="hover:text-white">Recetas en Air Fryer</Link></li>
            <li><Link href="/calculadora-freidora-de-aire/" className="hover:text-white">Calculadora Horno → Air Fryer</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Transparencia y Legal
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/sobre-nosotros/" className="hover:text-white">Sobre Nosotros y Metodología</Link></li>
            <li><Link href="/hola-hablamos/" className="hover:text-white">Contacto (¡Hola! ¿Hablamos?)</Link></li>
            <li><Link href="/aviso-afiliados-amazon/" className="hover:text-white">Aviso de Afiliados Amazon</Link></li>
            <li><Link href="/aviso-legal/" className="hover:text-white">Aviso Legal</Link></li>
            <li><Link href="/politica-privacidad/" className="hover:text-white">Política de Privacidad</Link></li>
            <li><Link href="/politica-de-cookies/" className="hover:text-white">Política de Cookies</Link></li>
            <li><Link href="/terminos-y-condiciones/" className="hover:text-white">Términos y Condiciones</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800 py-5 text-center text-xs text-stone-400 px-4">
        © {new Date().getFullYear()} {SITE_NAME}. En calidad de Afiliado de Amazon,
        obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables.
      </div>
    </footer>
  );
}
