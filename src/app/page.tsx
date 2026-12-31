import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/home/Hero";
import ConvectionOrbit from "@/components/home/ConvectionOrbit";
import OilVsAirSlider from "@/components/home/OilVsAirSlider";
import CulinaryCounters from "@/components/home/CulinaryCounters";
import ArticleCard from "@/components/ArticleCard";
import AirFryerCalculator from "@/components/AirFryerCalculator";
import AmazonAffiliateBox from "@/components/AmazonAffiliateBox";
import { JsonLd } from "@/components/Breadcrumbs";
import { HOME_STAR_AIRFRYERS } from "@/lib/amazon";
import {
  getCategories,
  getFeaturedImageArticles,
  getPublishedArticles,
  getPublishedByCategory,
} from "@/lib/content";
import { OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export default function HomePage() {
  const categories = getCategories();
  const published = getPublishedArticles();
  const wpCount = published.filter((a) => a.source === "wp").length;
  // Strictly verified real WebP < 100 KB photographs (requiresImage:true first, zero placeholders!)
  const photoGallery = getFeaturedImageArticles(12);
  const topGuides = published
    .filter((a) => !photoGallery.some((pg) => pg.path === a.path))
    .slice(0, 9);

  const orgSchema = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      description: SITE_TAGLINE,
      inLanguage: "es",
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      email: OWNER_EMAIL,
      founder: { "@type": "Person", name: OWNER_NAME },
    },
  ];

  return (
    <>
      <JsonLd data={orgSchema} />
      <Header />
      <main>
        <Hero activeCount={published.length} />

        <CulinaryCounters
          activeArticles={published.length}
          wpPreserved={wpCount}
          categoriesCount={categories.length}
        />

        {/* Top 3 Star Air Fryers Showcase with Live Amazon ES Prices, Photos & Comparison Toggle */}
        <section className="reveal mx-auto max-w-6xl px-4 pt-6 pb-2 sm:px-6">
          <AmazonAffiliateBox
            variant="showcase"
            heading="Top 3 Freidoras de Aire Estrella en Amazon"
            subheading="Cosori, Ninja y Philips: compara capacidades, características y precio actualizado en Amazon.es o Amazon.com."
            products={HOME_STAR_AIRFRYERS}
          />
        </section>

        {/* Mandatory Home Photographic Gallery (exclusively verified < 100 KB WebP images, zero placeholders) */}
        {photoGallery.length > 0 && (
          <section className="reveal mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#c84b21]">
                  Comparativas Destacadas con Fotografía Real
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-black text-stone-900">
                  Guías de Compra Imprescindibles en Cocina Saludable
                </h2>
              </div>
              <Link
                href="/freidoras-de-aire/"
                className="text-sm font-extrabold text-[#c84b21] hover:underline"
              >
                Ver todas las comparativas →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {photoGallery.map((art) => (
                <ArticleCard key={art.path} article={art} showImage />
              ))}
            </div>
          </section>
        )}

        {/* 8 Thematic Silo Hubs (every active article <= 3 clicks from Home) */}
        <section className="reveal mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-6">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2f6b4f]">
              Arquitectura Temática
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black text-stone-900">
              Explora los 8 Silos de Fritura Saludable
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => {
              const count = getPublishedByCategory(cat.slug).length;
              return (
                <Link
                  key={cat.slug}
                  href={`/${cat.slug}/`}
                  className="group rounded-2xl border border-[#e7dfd3] bg-white p-5 flex flex-col justify-between card-lift"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="rounded-full bg-[#f3ece1] px-2.5 py-0.5 text-[11px] font-bold text-[#9a3412]">
                        {cat.badge}
                      </span>
                      <span className="text-xs font-extrabold text-[#2f6b4f]">{count} guías</span>
                    </div>
                    <h3 className="text-lg font-extrabold text-stone-900 group-hover:text-[#c84b21] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-stone-600 line-clamp-3 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#c84b21]">
                    Entrar al hub <span aria-hidden="true">→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <ConvectionOrbit />
        <OilVsAirSlider />

        {/* Interactive Calculator Embedded */}
        <section className="reveal mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <AirFryerCalculator compact />
        </section>

        {/* Additional Editorial Guides */}
        {topGuides.length > 0 && (
          <section className="reveal mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2f6b4f]">
                  Tablas, Mantenimiento y Recetas Pilares
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-black text-stone-900">
                  Guías Técnicas y Recetas Verificadas
                </h2>
              </div>
              <Link
                href="/guias-y-tiempos/"
                className="text-sm font-extrabold text-[#c84b21] hover:underline"
              >
                Ver tablas °C/°F →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {topGuides.map((art) => (
                <ArticleCard key={art.path} article={art} showImage={Boolean(art.image?.src)} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
