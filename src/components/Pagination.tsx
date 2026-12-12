import Link from "next/link";

export default function Pagination({
  basePath,
  currentPage,
  totalPages,
}: {
  basePath: string;
  currentPage: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pageHref = (p: number) => (p === 1 ? `${basePath}` : `${basePath}pagina/${p}/`);

  const pages: number[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2) {
      pages.push(p);
    }
  }

  return (
    <nav aria-label="Paginación" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {currentPage > 1 && (
        <Link
          href={pageHref(currentPage - 1)}
          className="px-3.5 py-2 rounded-lg border border-[#e7dfd3] bg-white text-sm font-semibold text-stone-700 hover:border-[#c84b21] hover:text-[#c84b21]"
        >
          ← Anterior
        </Link>
      )}
      {pages.map((p, idx) => {
        const prev = pages[idx - 1];
        const showDots = prev !== undefined && p - prev > 1;
        return (
          <span key={p} className="inline-flex items-center gap-2">
            {showDots && <span className="px-1 text-stone-400">…</span>}
            <Link
              href={pageHref(p)}
              aria-current={p === currentPage ? "page" : undefined}
              className={`min-w-[2.4rem] text-center px-3 py-2 rounded-lg text-sm font-bold border transition-colors ${
                p === currentPage
                  ? "bg-[#c84b21] text-white border-[#c84b21]"
                  : "bg-white text-stone-700 border-[#e7dfd3] hover:border-[#c84b21] hover:text-[#c84b21]"
              }`}
            >
              {p}
            </Link>
          </span>
        );
      })}
      {currentPage < totalPages && (
        <Link
          href={pageHref(currentPage + 1)}
          className="px-3.5 py-2 rounded-lg border border-[#e7dfd3] bg-white text-sm font-semibold text-stone-700 hover:border-[#c84b21] hover:text-[#c84b21]"
        >
          Siguiente →
        </Link>
      )}
    </nav>
  );
}
