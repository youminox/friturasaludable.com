import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleLayout from "@/components/ArticleLayout";
import {
  getCategory,
  getPublishedArticles,
  getRelatedArticles,
  isArticlePublished,
  loadArticleDoc,
} from "@/lib/content";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  // Pre-render Day-1 active articles at build time; vault articles render on-demand with ISR 86400
  return getPublishedArticles()
    .slice(0, 120)
    .map((a) => ({ categoria: a.urlCategory, slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string; slug: string }>;
}): Promise<Metadata> {
  const { categoria, slug } = await params;
  const doc = loadArticleDoc(categoria, slug);
  if (!doc) return {};

  const publishedNow = isArticlePublished(doc);
  const canonicalUrl = `${SITE_URL}${doc.path}`;
  const rawSeo = (doc.seoTitle || doc.title).trim();
  const titleMeta =
    rawSeo.length <= 42 && !rawSeo.toLowerCase().includes("fritura saludable")
      ? rawSeo
      : { absolute: rawSeo };

  const ogImage = doc.image?.src
    ? {
        url: `${SITE_URL}${doc.image.src}`,
        width: doc.image.width || 1200,
        height: doc.image.height || 675,
        alt: doc.image.alt || doc.title,
      }
    : {
        url: `${SITE_URL}${doc.category === "recetas" ? "/img/recipe-default.webp" : "/img/og-default.webp"}`,
        width: 1200,
        height: 675,
        alt: doc.title,
      };

  return {
    title: titleMeta,
    description: doc.metaDescription,
    alternates: { canonical: canonicalUrl },
    robots: publishedNow
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        }
      : { index: false, follow: true },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title: rawSeo,
      description: doc.metaDescription,
      siteName: SITE_NAME,
      publishedTime: doc.datePublished,
      modifiedTime: doc.dateModified,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: rawSeo,
      description: doc.metaDescription,
      images: [ogImage.url],
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ categoria: string; slug: string }>;
}) {
  const { categoria, slug } = await params;
  const doc = loadArticleDoc(categoria, slug);
  if (!doc) notFound();

  const cat = getCategory(doc.category);
  if (!cat) notFound();

  const publishedNow = isArticlePublished(doc);
  const related = getRelatedArticles(doc.path, 6);

  return (
    <ArticleLayout
      article={doc}
      category={cat}
      related={related}
      isVaultPreview={!publishedNow}
    />
  );
}
