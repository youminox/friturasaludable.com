import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <span className="inline-block rounded-full bg-[#f3ece1] px-4 py-1 text-xs font-extrabold text-[#c84b21]">
          Error 404
        </span>
        <h1 className="mt-4 text-3xl sm:text-4xl font-black text-stone-900">
          Esta página no está disponible
        </h1>
        <p className="mt-3 text-stone-600">
          Puede que la guía se haya consolidado o movido a una categoría más clara. Explora nuestras
          comparativas principales o usa la calculadora de tiempos °C/°F.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-5 py-3 text-sm font-bold text-white"
          >
            Ir al Inicio
          </Link>
          <Link
            href="/freidoras-de-aire/"
            className="rounded-xl border border-[#e7dfd3] bg-white px-5 py-3 text-sm font-bold text-stone-800 hover:border-[#c84b21]"
          >
            Ver Freidoras de Aire
          </Link>
          <Link
            href="/calculadora-freidora-de-aire/"
            className="rounded-xl border border-[#e7dfd3] bg-white px-5 py-3 text-sm font-bold text-stone-800 hover:border-[#c84b21]"
          >
            Calculadora Horno → Air Fryer
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
