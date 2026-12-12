import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import AirFryerCalculator from "@/components/AirFryerCalculator";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Calculadora Horno a Freidora de Aire (°C/°F y Minutos) + Selector de Litros",
  description:
    "Convierte al instante cualquier receta de horno convencional a freidora de aire en °C o °F y calcula exactamente cuántos litros necesita tu familia.",
  alternates: { canonical: `${SITE_URL}/calculadora-freidora-de-aire/` },
};

export default function CalculatorPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: "Calculadora Horno → Air Fryer", href: "/calculadora-freidora-de-aire/" },
          ]}
        />

        <AirFryerCalculator />

        <section className="mt-8 rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-8 article-prose">
          <h2>¿Por qué hay que bajar temperatura y tiempo frente al horno?</h2>
          <p>
            Una freidora de aire concentra una resistencia de entre 1400 W y 2470 W dentro de una
            cavidad compacta impulsada por un ventilador de convección rápida. Esa densidad térmica
            transfiere el calor a la superficie del alimento de forma mucho más directa que un horno
            doméstico de 65 litros.
          </p>
          <ul>
            <li>
              <strong>Regla térmica general:</strong> resta <strong>20 °C (o 25–35 °F)</strong> a la
              temperatura indicada para horno tradicional, y hasta <strong>25 °C</strong> en
              bizcochos o masas con azúcar para evitar que se queme la corteza antes de cuajar el
              centro.
            </li>
            <li>
              <strong>Regla de tiempo:</strong> reduce el tiempo de horneado entre un{" "}
              <strong>20 % y un 25 %</strong> y revisa siempre el punto a mitad del ciclo.
            </li>
            <li>
              <strong>Elección de litros reales:</strong> calcula entre <strong>1.5 y 2 litros</strong>{" "}
              de cesta por adulto si deseas cocinar raciones en una sola tanda sin apilar alimentos.
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
