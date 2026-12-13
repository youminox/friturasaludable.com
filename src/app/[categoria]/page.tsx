import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ArticleCard from "@/components/ArticleCard";
import Pagination from "@/components/Pagination";
import {
  getCategories,
  getCategory,
  getCategoryPageCount,
  getPublishedByCategory,
} from "@/lib/content";
import { PER_PAGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export async function generateStaticParams() {
  return getCategories().map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string }>;
}): Promise<Metadata> {
  const { categoria } = await params;
  const cat = getCategory(categoria);
  if (!cat) return {};
  return {
    title: `${cat.name}: Comparativas y Guías`,
    description: cat.description,
    alternates: { canonical: `${SITE_URL}/${cat.slug}/` },
    openGraph: {
      type: "website",
      url: `${SITE_URL}/${cat.slug}/`,
      title: `${cat.name} | ${SITE_NAME}`,
      description: cat.description,
      images: [
        {
          url: `${SITE_URL}/img/og-default.webp`,
          width: 1200,
          height: 675,
          alt: `${cat.name} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${cat.name} | ${SITE_NAME}`,
      description: cat.description,
      images: [`${SITE_URL}/img/og-default.webp`],
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categoria: string }>;
}) {
  const { categoria } = await params;
  const cat = getCategory(categoria);
  if (!cat) notFound();

  const allInCat = getPublishedByCategory(cat.slug);
  const totalPages = getCategoryPageCount(cat.slug);
  const items = allInCat.slice(0, PER_PAGE);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: cat.name, href: `/${cat.slug}/` },
          ]}
        />

        <section className="mb-8 rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-8 shadow-sm">
          <span className="inline-block rounded-full bg-[#e6f2ec] px-3 py-1 text-xs font-extrabold text-[#2f6b4f]">
            {cat.badge} · {allInCat.length} artículos activos
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
            {cat.name}
          </h1>
          <p className="mt-3 text-base text-stone-600 max-w-3xl leading-relaxed">
            {cat.description}
          </p>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((art) => (
            <ArticleCard key={art.path} article={art} showImage={Boolean(art.image?.src)} />
          ))}
        </div>

        <Pagination basePath={`/${cat.slug}/`} currentPage={1} totalPages={totalPages} />
      </main>
      <Footer />
    </>
  );
}
