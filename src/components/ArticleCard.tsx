import Image from "next/image";
import Link from "next/link";
import type { ArticleIndexEntry } from "@/lib/content";

const CAT_LABELS: Record<string, string> = {
  "freidoras-de-aire": "Freidoras de Aire",
  "hornos-y-doble-cesta": "Hornos y Doble Cesta",
  comparativas: "Comparativas",
  accesorios: "Accesorios",
  "coccion-saludable": "Sin Tóxicos",
  "guias-y-tiempos": "Tiempos y Guías",
  "limpieza-y-mantenimiento": "Limpieza y Averías",
  recetas: "Recetas",
};

export default function ArticleCard({
  article,
  showImage = true,
}: {
  article: ArticleIndexEntry;
  showImage?: boolean;
}) {
  const hasPhoto = showImage && Boolean(article.image?.src);
  const catLabel = CAT_LABELS[article.category] || article.category;

  return (
    <Link
      href={article.path}
      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e7dfd3] bg-white card-lift"
    >
      <div>
        {hasPhoto && article.image && (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#f3ece1]">
            <Image
              src={article.image.src}
              alt={article.image.alt || article.title}
              width={article.image.width || 1200}
              height={article.image.height || 675}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
        )}
        <div className="p-5">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
            <span className="rounded-full bg-[#f3ece1] px-2.5 py-0.5 text-[#9a3412]">
              {catLabel}
            </span>
            <span className="rounded-full bg-[#e6f2ec] px-2.5 py-0.5 text-[#2f6b4f]">
              {article.type === "transactional" ? "Comparativa" : "Guía Técnica"}
            </span>
            <span className="text-stone-500 font-semibold normal-case">
              {article.readingMinutes} min
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-stone-900 leading-snug group-hover:text-[#c84b21] transition-colors line-clamp-2">
            {article.title}
          </h3>
          <p className="mt-2 text-sm text-stone-600 line-clamp-2 leading-relaxed">
            {article.excerpt}
          </p>
        </div>
      </div>
      <div className="px-5 pb-4 pt-1 flex items-center justify-between text-xs font-bold text-[#c84b21]">
        <span>Leer guía completa</span>
        <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">
          →
        </span>
      </div>
    </Link>
  );
}
