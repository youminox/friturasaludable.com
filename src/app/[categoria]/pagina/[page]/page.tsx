import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ArticleCard from "@/components/ArticleCard";
import Pagination from "@/components/Pagination";
import {
  getCategory,
  getCategoryPageCount,
  getPublishedByCategory,
} from "@/lib/content";
import { PER_PAGE, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string; page: string }>;
}): Promise<Metadata> {
  const { categoria, page } = await params;
  const cat = getCategory(categoria);
  const pageNum = Number(page);
  if (!cat || !Number.isInteger(pageNum) || pageNum < 2) return {};
  return {
    title: `${cat.name} — Página ${pageNum}`,
    description: `${cat.description} Página ${pageNum} del archivo actualizado.`,
    alternates: { canonical: `${SITE_URL}/${cat.slug}/pagina/${pageNum}/` },
  };
}

export default async function CategoryPaginatedPage({
  params,
}: {
  params: Promise<{ categoria: string; page: string }>;
}) {
  const { categoria, page } = await params;
  const cat = getCategory(categoria);
  const pageNum = Number(page);
  if (!cat || !Number.isInteger(pageNum) || pageNum < 2) notFound();

  const allInCat = getPublishedByCategory(cat.slug);
  const totalPages = getCategoryPageCount(cat.slug);
  if (pageNum > totalPages) notFound();

  const start = (pageNum - 1) * PER_PAGE;
  const items = allInCat.slice(start, start + PER_PAGE);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: cat.name, href: `/${cat.slug}/` },
            { name: `Página ${pageNum}`, href: `/${cat.slug}/pagina/${pageNum}/` },
          ]}
        />

        <div className="mb-7">
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
            {cat.name} — Página {pageNum} de {totalPages}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((art) => (
            <ArticleCard key={art.path} article={art} showImage={Boolean(art.image?.src)} />
          ))}
        </div>

        <Pagination basePath={`/${cat.slug}/`} currentPage={pageNum} totalPages={totalPages} />
      </main>
      <Footer />
    </>
  );
}
