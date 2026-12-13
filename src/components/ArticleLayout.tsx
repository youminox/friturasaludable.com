import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ReadingProgress from "@/components/ReadingProgress";
import Breadcrumbs, { JsonLd } from "@/components/Breadcrumbs";
import AmazonAffiliateBox from "@/components/AmazonAffiliateBox";
import AdSenseInArticle from "@/components/AdSenseInArticle";
import ArticleCard from "@/components/ArticleCard";
import OpenChatButton from "@/components/OpenChatButton";
import type { ArticleDoc, ArticleIndexEntry, Category } from "@/lib/content";
import { OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export default function ArticleLayout({
  article,
  category,
  related,
  isVaultPreview = false,
}: {
  article: ArticleDoc;
  category: Category;
  related: ArticleIndexEntry[];
  isVaultPreview?: boolean;
}) {
  const canonicalUrl = `${SITE_URL}${article.path}`;
  const hasPhoto = Boolean(article.image?.src);
  const articleSchemaImage =
    hasPhoto && article.image
      ? `${SITE_URL}${article.image.src}`
      : `${SITE_URL}/img/og-default.webp`;
  const recipeSchemaImage =
    hasPhoto && article.image
      ? `${SITE_URL}${article.image.src}`
      : `${SITE_URL}/img/recipe-default.webp`;

  // Valid Spanish JSON-LD schemas (NO fake AggregateRating!)
  const schemas: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.metaDescription,
      mainEntityOfPage: canonicalUrl,
      inLanguage: "es",
      datePublished: article.datePublished,
      dateModified: article.dateModified,
      author: {
        "@type": "Organization",
        name: `Equipo Editorial de ${SITE_NAME}`,
        url: `${SITE_URL}/sobre-nosotros/`,
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
      },
      image: [articleSchemaImage],
    },
  ];

  if (article.type === "transactional" && article.products && article.products.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: article.title,
      itemListElement: article.products.map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: p.name,
      })),
    });
  }

  // Emit valid Recipe JSON-LD ONLY on genuine recipes in /recetas/ with real ingredients, steps & image
  if (
    article.category === "recetas" &&
    article.recipe &&
    article.recipe.recipeIngredient?.length > 0 &&
    article.recipe.recipeInstructions?.length > 0
  ) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: article.title,
      description: article.metaDescription,
      inLanguage: "es",
      datePublished: article.datePublished,
      keywords: article.primaryKeyword,
      author: {
        "@type": "Organization",
        name: `Equipo Editorial de ${SITE_NAME}`,
        url: `${SITE_URL}/sobre-nosotros/`,
      },
      image: [recipeSchemaImage],
      prepTime: article.recipe.prepTime,
      cookTime: article.recipe.cookTime,
      totalTime: article.recipe.totalTime,
      recipeYield: article.recipe.recipeYield,
      recipeCategory: "Freidora de Aire",
      recipeCuisine: "Saludable",
      recipeIngredient: article.recipe.recipeIngredient,
      recipeInstructions: article.recipe.recipeInstructions.map((step, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        text: step,
      })),
    });
  }

  if (article.faqs && article.faqs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: article.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.a,
        },
      })),
    });
  }

  return (
    <>
      <ReadingProgress />
      <Header />
      <JsonLd data={schemas} />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: category.name, href: `/${category.slug}/` },
            { name: article.title, href: article.path },
          ]}
        />

        {isVaultPreview && (
          <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
            Artículo programado en bóveda ISR para publicación orgánica el {article.releaseAt}.
          </div>
        )}

        {/* Dual Header Variant: Photo vs Rich Editorial Typographic Header (zero empty placeholders!) */}
        <header className="mb-7">
          {hasPhoto && article.image ? (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                <Link
                  href={`/${category.slug}/`}
                  className="rounded-full bg-[#f3ece1] px-3 py-1 text-[#9a3412] hover:bg-[#e7dfd3]"
                >
                  {category.name}
                </Link>
                <span className="rounded-full bg-[#e6f2ec] px-3 py-1 text-[#2f6b4f]">
                  {article.type === "transactional" ? "Análisis & Comparativa" : "Guía Técnica"}
                </span>
                <span className="text-stone-500">
                  Actualizado: {article.dateModified} · {article.readingMinutes} min de lectura
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-stone-900 leading-tight">
                {article.title}
              </h1>
              <div className="mt-5 overflow-hidden rounded-2xl border border-[#e7dfd3] bg-[#f3ece1] shadow-sm">
                <Image
                  src={article.image.src}
                  alt={article.image.alt || article.title}
                  width={article.image.width || 1200}
                  height={article.image.height || 675}
                  priority
                  sizes="(max-width: 896px) 100vw, 896px"
                  className="w-full h-auto object-cover"
                />
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-[#e7dfd3] bg-gradient-to-br from-[#1c1917] via-[#292524] to-[#3a241b] p-6 sm:p-9 text-white shadow-sm">
              <div className="mb-3.5 flex flex-wrap items-center gap-2 text-xs font-bold">
                <Link
                  href={`/${category.slug}/`}
                  className="rounded-full bg-amber-500/20 border border-amber-400/30 px-3 py-1 text-amber-300 hover:bg-amber-500/30"
                >
                  {category.name}
                </Link>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-emerald-200">
                  {article.type === "transactional" ? "Comparativa Técnica" : "Guía Práctica °C / °F"}
                </span>
                <span className="text-stone-300 font-medium">
                  {article.readingMinutes} min lectura · {article.dateModified}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight text-white">
                {article.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-stone-300 max-w-2xl leading-relaxed">
                {article.metaDescription}
              </p>
            </div>
          )}
        </header>

        {/* Quick Answer / Featured Snippet & Key Points Box */}
        <section className="mb-8 rounded-2xl border-l-4 border-[#c84b21] bg-white p-5 sm:p-6 shadow-sm border-y border-r border-[#e7dfd3]">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#c84b21]">
            {article.type === "transactional" ? "Veredicto Rápido" : "Respuesta Directa"}
          </p>
          <p className="mt-2 text-sm sm:text-base font-medium text-stone-800 leading-relaxed">
            {article.quickAnswer}
          </p>
          {article.keyPoints && article.keyPoints.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-4 border-t border-[#f0e9de]">
              {article.keyPoints.slice(0, 3).map((kp, i) => (
                <li key={i} className="rounded-xl bg-[#faf6f0] p-3 text-xs text-stone-700 leading-snug">
                  <strong className="text-[#2f6b4f]">Clave {i + 1}:</strong> {kp}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Table of Contents with #anchor links */}
        {article.toc && article.toc.length >= 2 && (
          <nav
            aria-label="Tabla de contenidos"
            className="mb-8 rounded-2xl border border-[#e7dfd3] bg-[#f3ece1]/70 p-5"
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-stone-700 mb-2.5">
              En esta guía encontrarás
            </p>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {article.toc.map((t, idx) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    className="text-stone-800 hover:text-[#c84b21] font-medium transition-colors"
                  >
                    {idx + 1}. {t.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Top Technical Comparison / Times Table */}
        {article.comparison && article.comparison.rows?.length > 0 && (
          <section className="mb-8 overflow-x-auto rounded-2xl border border-[#e7dfd3] bg-white shadow-sm">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[#f3ece1] text-stone-900">
                  {article.comparison.columns.map((col) => (
                    <th key={col} className="px-4 py-3 font-extrabold border-b border-[#e7dfd3]">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {article.comparison.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-[#f0e9de] last:border-0 hover:bg-[#faf6f0]/70">
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`px-4 py-3 ${ci === 0 ? "font-bold text-stone-900" : "text-stone-700"}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Transactional Top Amazon Selection */}
        {article.type === "transactional" && article.products && article.products.length > 0 && (
          <AmazonAffiliateBox
            products={article.products}
            heading="Comparativa y Enlaces Directos en Amazon"
          />
        )}

        {/* Informational Upper Compact Amazon Recommendation Strip */}
        {article.type === "informational" && article.products && article.products.length > 0 && (
          <AmazonAffiliateBox
            products={article.products.slice(0, 2)}
            variant="compact"
            heading="Equipamiento Clave para Esta Guía"
          />
        )}

        {/* AdSense In-Article Unit 1 (Upper High-Viewability Position, verified slot 5970091293) */}
        {!isVaultPreview && <AdSenseInArticle />}

        {/* Main Editorial Body */}
        <article
          className="article-prose"
          dangerouslySetInnerHTML={{ __html: article.html }}
        />

        {/* Informational Contextual Amazon Box */}
        {article.type === "informational" && article.products && article.products.length > 0 && (
          <AmazonAffiliateBox
            products={article.products}
            heading="Equipamiento Recomendado para Aplicar Esta Guía"
          />
        )}

        {/* AdSense In-Article Unit 2 (Pre-FAQ High-Engagement Position, verified slot 5970091293) */}
        {!isVaultPreview && <AdSenseInArticle />}

        {/* Interactive Calculator & AI Chat CTA */}
        <div className="my-8 rounded-2xl border border-[#e7dfd3] bg-[#f3ece1] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-stone-900">
              ¿Necesitas adaptar tiempos o elegir litros para tu cocina?
            </p>
            <p className="text-xs text-stone-600 mt-0.5">
              Usa nuestra calculadora Horno → Air Fryer o consulta al Asesor IA al instante.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/calculadora-freidora-de-aire/"
              className="rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
            >
              ⏱️ Abrir Calculadora
            </Link>
            <OpenChatButton label="Preguntar al Asesor IA" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6b4f] hover:bg-[#23533c] px-4 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer" />
          </div>
        </div>

        {/* Collapsible FAQs */}
        {article.faqs && article.faqs.length > 0 && (
          <section className="my-10">
            <h2 className="text-xl sm:text-2xl font-black text-stone-900 mb-4">
              Preguntas Frecuentes
            </h2>
            <div className="space-y-3">
              {article.faqs.map((faq, idx) => (
                <details
                  key={idx}
                  open={idx === 0}
                  className="group rounded-2xl border border-[#e7dfd3] bg-white p-4 sm:p-5"
                >
                  <summary className="cursor-pointer list-none font-extrabold text-stone-900 flex items-center justify-between gap-3">
                    <span>{faq.q}</span>
                    <span className="text-[#c84b21] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm text-stone-700 leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* E-E-A-T Editorial Authority & Safety Note */}
        <aside className="my-10 rounded-2xl border border-[#e7dfd3] bg-white p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2f6b4f] text-white font-black text-base">
              FS
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#2f6b4f]">
                Equipo Técnico y Culinario · {SITE_NAME}
              </p>
              <p className="mt-1 text-sm text-stone-700 leading-relaxed">
                Revisado bajo nuestra{" "}
                <Link href="/sobre-nosotros/" className="font-bold text-[#c84b21] underline">
                  metodología editorial independiente
                </Link>{" "}
                de evaluación de electrodomésticos, materiales alimentarios libres de PFAS/PFOA y
                tiempos reales de cocción. Proyecto gestionado por {OWNER_NAME}. Nota informativa:
                el contenido nutricional tiene carácter divulgativo y no sustituye asesoramiento
                médico ni dietético individualizado.
              </p>
            </div>
          </div>
        </aside>

        {/* Synchronized Related Articles (zero vault leaks) */}
        {related.length > 0 && (
          <section className="mt-12 pt-8 border-t border-[#e7dfd3]">
            <h2 className="text-xl sm:text-2xl font-black text-stone-900 mb-5">
              Guías Relacionadas que Te Pueden Interesar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((r) => (
                <ArticleCard key={r.path} article={r} showImage={Boolean(r.image?.src)} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </>
  );
}
