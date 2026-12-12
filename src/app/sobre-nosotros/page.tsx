import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sobre Nosotros y Metodología Editorial",
  description: `Conoce la metodología de evaluación de freidoras de aire, seguridad de materiales sin PFAS y tiempos reales de cocción de ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/sobre-nosotros/` },
};

export default function SobreNosotrosPage() {
  return (
    <SimplePage
      title="Sobre Nosotros y Metodología Editorial"
      subtitle="Cómo analizamos freidoras de aire, materiales libres de tóxicos y parámetros técnicos de cocción."
      path="/sobre-nosotros/"
    >
      <h2>Nuestra Misión en {SITE_NAME}</h2>
      <p>
        <strong>{SITE_NAME} ({SITE_DOMAIN})</strong> es un portal editorial independiente dedicado a
        la cocción saludable por convección y al equipamiento de cocina libre de tóxicos. Nuestro
        objetivo es ayudar a familias y usuarios de España, Estados Unidos y Latinoamérica a elegir
        electrodomésticos duraderos y cocinar con resultados crujientes reduciendo drásticamente el
        consumo de aceites refinados y grasas oxidadas.
      </p>

      <h2>Metodología de Evaluación Técnica</h2>
      <ul>
        <li>
          <strong>Capacidad útil real y dimensiones:</strong> contrastamos los litros comerciales con
          el área de base utilizable (cesta cuadrada vs redonda, cajones Dual Zone y bandejas de
          hornos freidora) y el espacio real necesario en encimera.
        </li>
        <li>
          <strong>Seguridad de materiales alimentarios:</strong> priorizamos información verificable
          sobre ausencia de PFOA, PFAS y BPA, distinguiendo entre recubrimientos cerámicos, acero
          inoxidable 304, vidrio borosilicato y revestimientos PTFE tradicionales.
        </li>
        <li>
          <strong>Rendimiento térmico y eficiencia eléctrica:</strong> evaluamos rangos reales de
          temperatura (30 °C a 240 °C), potencia en vatios, doble resistencia, nivel de ruido y
          consumo estimado en kWh frente a hornos convencionales.
        </li>
        <li>
          <strong>Tablas y recetas verificadas:</strong> unificamos cada plato o consulta en una sola
          guía pilar con temperaturas en °C y °F, tiempos de volteo y temperaturas internas seguras.
        </li>
      </ul>

      <h2>Nota Informativa Sobre Salud y Nutrición</h2>
      <p>
        Todos los artículos que abordan ahorro calórico, reducción de acrilamidas, tipos de aceite o
        hábitos de alimentación saludable tienen finalidad exclusivamente informativa y divulgativa.
        No constituyen asesoramiento médico, clínico ni nutricional personalizado; ante patologías o
        dietas terapéuticas, consulta siempre con un profesional sanitario colegiado.
      </p>

      <h2>Titularidad y Transparencia</h2>
      <p>
        Este sitio web pertenece a <strong>{OWNER_NAME}</strong>, domiciliado en{" "}
        <strong>{OWNER_LOCATION}</strong>. Para consultas editoriales, correcciones técnicas o
        colaboraciones puedes escribir a{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
      </p>
    </SimplePage>
  );
}
