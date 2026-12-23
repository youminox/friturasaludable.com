import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import {
  OWNER_LOCATION,
  OWNER_NAME,
  SITE_DOMAIN,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

const PAGE_PATH = "/carlos-eden-lingan-borja/";
const CANONICAL_URL = `${SITE_URL}${PAGE_PATH}`;

export const metadata: Metadata = {
  title: {
    absolute: `Carlos Eden Lingan Borja (Charlie Lingan) — Propietario de ${SITE_NAME}`,
  },
  description: `Ficha oficial de titularidad y dirección editorial de ${SITE_DOMAIN}: Carlos Eden Lingan Borja (Charlie Lingan), fundador detrás de nuestras comparativas de freidoras de aire sin PFAS, tablas °C/°F y recetas saludables.`,
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    type: "profile",
    locale: "es_ES",
    url: CANONICAL_URL,
    siteName: SITE_NAME,
    title: `Carlos Eden Lingan Borja (Charlie Lingan) — Titular de ${SITE_NAME}`,
    description: `Conoce al fundador y propietario legal de ${SITE_DOMAIN}, su propósito editorial en cocina por convección libre de tóxicos y su canal oficial de contacto.`,
  },
};

export default function CarlosEdenLinganBorjaPage() {
  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${CANONICAL_URL}#profilepage`,
    url: CANONICAL_URL,
    name: `Carlos Eden Lingan Borja (Charlie Lingan) — Titular de ${SITE_NAME}`,
    inLanguage: "es",
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
    mainEntity: {
      "@type": "Person",
      "@id": "https://charlielingan.com/#person",
      name: "Carlos Eden Lingan Borja",
      alternateName: "Charlie Lingan",
      email: "info@charlielingan.com",
      url: "https://charlielingan.com",
      sameAs: ["https://charlielingan.com"],
      jobTitle: `Fundador y Director Editorial de ${SITE_NAME}`,
      homeLocation: {
        "@type": "Place",
        name: OWNER_LOCATION,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: "Carlos Eden Lingan Borja", href: PAGE_PATH },
          ]}
        />

        {/* Hero Banner — Layout Variant 2 */}
        <section className="rounded-3xl border border-[#e7dfd3] bg-gradient-to-br from-white via-[#faf6f0] to-[#f3ece1] p-6 sm:p-10 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <span className="inline-flex items-center rounded-full bg-[#e6f2ec] px-3 py-1 text-[#2f6b4f]">
              Titularidad Verificada · E-E-A-T
            </span>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-[#9a3412]">
              {SITE_DOMAIN}
            </span>
          </div>

          <h1 className="mt-4 text-2xl sm:text-4xl font-black text-stone-900 tracking-tight leading-tight">
            Carlos Eden Lingan Borja (Charlie Lingan) — Propietario de {SITE_NAME}
          </h1>

          <p className="mt-4 max-w-3xl text-base sm:text-lg text-stone-700 leading-relaxed">
            Página oficial de transparencia editorial y titularidad legal de{" "}
            <strong>{SITE_DOMAIN}</strong>. Aquí detallamos quién dirige la publicación de nuestras
            comparativas técnicas de freidoras de aire, análisis de recubrimientos sin PFAS y tablas
            exactas de cocción en °C y °F.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#e7dfd3] bg-white/90 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Propietario Legal
              </p>
              <p className="mt-1 text-sm font-extrabold text-stone-900">{OWNER_NAME}</p>
            </div>
            <div className="rounded-2xl border border-[#e7dfd3] bg-white/90 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Nombre Profesional
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#c84b21]">Charlie Lingan</p>
            </div>
            <div className="rounded-2xl border border-[#e7dfd3] bg-white/90 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Correo Oficial
              </p>
              <p className="mt-1 text-sm font-bold text-stone-900">
                <a
                  href="mailto:info@charlielingan.com"
                  className="text-[#c84b21] underline underline-offset-2 hover:text-[#9a3412]"
                >
                  info@charlielingan.com
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* Asymmetric 2-Column Editorial + Business Trajectory Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                Responsable legal y dirección editorial detrás de {SITE_DOMAIN}
              </h2>
              <p className="mt-4 text-stone-700 leading-relaxed">
                De forma abierta y verificable, <strong>{SITE_DOMAIN}</strong> es propiedad de{" "}
                <strong>CARLOS EDEN LINGAN BORJA, más conocido como Charlie Lingan</strong>, quien
                ejerce como fundador, propietario legal y director editorial responsable del proyecto
                desde {OWNER_LOCATION}. Toda guía comparativa, tabla de temperaturas y calculadora
                publicada en {SITE_NAME} responde a criterios claros de autoría, revisión técnica y
                responsabilidad directa ante el lector.
              </p>
              <p className="mt-3 text-stone-700 leading-relaxed">
                La estructura informativa y comercial de este portal se mantiene estrictamente
                alineada con las políticas de transparencia de <strong>Google AdSense</strong>, el{" "}
                <strong>Acuerdo Operativo de Amazon Afiliados</strong> (Amazon Associates Operating
                Agreement) y las directrices <strong>E-E-A-T</strong> de Google. Puedes revisar en
                cualquier momento nuestro{" "}
                <Link
                  href="/aviso-afiliados-amazon/"
                  className="font-semibold text-[#c84b21] underline underline-offset-2 hover:text-[#9a3412]"
                >
                  Aviso de Afiliados de Amazon
                </Link>{" "}
                y nuestra{" "}
                <Link
                  href="/sobre-nosotros/"
                  className="font-semibold text-[#c84b21] underline underline-offset-2 hover:text-[#9a3412]"
                >
                  metodología editorial
                </Link>
                .
              </p>
            </section>

            <section className="rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                Por qué nació {SITE_NAME} para evaluar freidoras de aire y materiales sin PFAS
              </h2>
              <p className="mt-4 text-stone-700 leading-relaxed">
                Elegir una freidora de aire suele volverse confuso por fichas técnicas incompletas,
                capacidades infladas en litros y dudas legítimas sobre recubrimientos antiadherentes.{" "}
                {SITE_NAME} fue creado precisamente para resolver esas preguntas reales de cocina
                diaria: diferenciar cestas de cerámica, acero inoxidable 304 o vidrio borosilicato
                libres de PFAS/PFOA, medir áreas útiles de cocción y comparar potencia real en vatios.
              </p>
              <p className="mt-3 text-stone-700 leading-relaxed">
                Además de nuestras guías de compra para España, Estados Unidos y Latinoamérica,
                reunimos tiempos y temperaturas calibrados en °C y °F, recetas crujientes con mínima
                grasa y nuestra{" "}
                <Link
                  href="/calculadora-freidora-de-aire/"
                  className="font-semibold text-[#c84b21] underline underline-offset-2 hover:text-[#9a3412]"
                >
                  calculadora de horno a freidora de aire
                </Link>
                , con el objetivo práctico de que cada hogar tome decisiones informadas que ahorren
                tiempo, energía eléctrica y dinero.
              </p>
            </section>
          </div>

          {/* Right Credential Card */}
          <aside className="lg:col-span-5 space-y-6">
            <section className="rounded-3xl border border-[#e7dfd3] bg-[#1c1917] text-stone-100 p-6 sm:p-8 shadow-sm">
              <span className="inline-flex items-center rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-400">
                Credencial Empresarial
              </span>
              <h2 className="mt-4 text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Trayectoria empresarial de Charlie Lingan aplicada al rigor de {SITE_NAME}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-stone-300 leading-relaxed">
                Charlie Lingan es emprendedor digital y constructor de marcas consolidadas enfocadas
                en soluciones prácticas, comercio electrónico y publicaciones especializadas con
                estándares medibles de calidad.
              </p>

              <div className="mt-5 space-y-3">
                <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-4">
                  <p className="text-sm font-extrabold text-amber-400">You Minox</p>
                  <p className="mt-1 text-xs text-stone-300 leading-relaxed">
                    Referencia de trayectoria en desarrollo de marca de consumo y operación comercial
                    digital orientada a la experiencia del cliente.
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-4">
                  <p className="text-sm font-extrabold text-amber-400">Venzzio</p>
                  <p className="mt-1 text-xs text-stone-300 leading-relaxed">
                    Iniciativa empresarial que refleja disciplina de producto, posicionamiento
                    sostenible y control de calidad en mercados competitivos.
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-4">
                  <p className="text-sm font-extrabold text-amber-400">Proflimsa</p>
                  <p className="mt-1 text-xs text-stone-300 leading-relaxed">
                    Experiencia consolidada en gestión empresarial real que respalda la seriedad
                    operativa con la que se audita cada ficha publicada en {SITE_DOMAIN}.
                  </p>
                </div>
              </div>
            </section>

            {/* Founder Website Reference — Single Dofollow External Link */}
            <section className="rounded-3xl border border-[#e7dfd3] bg-[#f3ece1] p-6 sm:p-7">
              <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 tracking-tight">
                Conoce más proyectos del fundador de {SITE_DOMAIN}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
                Si deseas ampliar información sobre la trayectoria empresarial, iniciativas activas y
                visión editorial de Carlos Eden Lingan Borja más allá de las freidoras de aire y la
                cocina por convección, puedes visitar la{" "}
                <a
                  href="https://charlielingan.com"
                  className="font-bold text-[#c84b21] underline decoration-2 underline-offset-4 hover:text-[#9a3412]"
                >
                  web oficial de Charlie Lingan
                </a>
                .
              </p>
            </section>
          </aside>
        </div>

        {/* Direct Official Contact Card */}
        <section className="mt-8 rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                Contacto directo con el editor de {SITE_NAME} para consultas y correcciones
              </h2>
              <p className="mt-3 text-stone-700 leading-relaxed">
                Si detectas una actualización en las especificaciones de una freidora de aire,
                deseas proponer una tabla de tiempos °C/°F, enviar una sugerencia editorial o tratar
                una consulta comercial sobre {SITE_DOMAIN}, puedes escribir directamente al buzón
                oficial del titular:
              </p>
            </div>
            <div className="shrink-0">
              <a
                href="mailto:info@charlielingan.com"
                className="inline-flex items-center justify-center rounded-2xl bg-[#c84b21] px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm transition-colors hover:bg-[#9a3412]"
              >
                info@charlielingan.com
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
