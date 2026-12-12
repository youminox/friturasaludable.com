import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso de Afiliados de Amazon",
  description: `Transparencia sobre el Programa de Afiliados de Amazon en ${SITE_DOMAIN} (España y Estados Unidos/Latam).`,
  alternates: { canonical: `${SITE_URL}/aviso-afiliados-amazon/` },
};

export default function AvisoAfiliadosPage() {
  return (
    <SimplePage
      title="Aviso de Afiliados de Amazon"
      subtitle="Declaración de transparencia sobre monetización y enlaces recomendados."
      path="/aviso-afiliados-amazon/"
    >
      <h2>Participación en el Programa de Afiliados de Amazon</h2>
      <p>
        <strong>{SITE_NAME} ({SITE_DOMAIN})</strong>, web perteneciente a{" "}
        <strong>{OWNER_NAME}</strong>, domiciliado en <strong>{OWNER_LOCATION}</strong> (email:{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>), participa en el Programa de Afiliados
        de Amazon Services LLC y de Amazon EU, programas de publicidad para afiliados diseñados para
        ofrecer a sitios web un modo de obtener comisiones por publicidad mediante enlaces hacia{" "}
        <strong>Amazon.es</strong> y <strong>Amazon.com</strong>.
      </p>

      <h2>¿Aumenta el Precio para Ti?</h2>
      <p>
        <strong>No.</strong> Comprar a través de nuestros enlaces etiquetados con{" "}
        <code>rel=&quot;nofollow sponsored&quot;</code> mantiene exactamente el mismo precio,
        garantía y condiciones de devolución de Amazon. Las comisiones nos permiten financiar el
        mantenimiento técnico del sitio, las pruebas comparativas y herramientas gratuitas como
        nuestra calculadora de tiempos.
      </p>

      <h2>Independencia Editorial</h2>
      <p>
        Nuestras recomendaciones se basan en criterios técnicos objetivos (capacidad real en litros,
        potencia en vatios, seguridad de materiales libres de PFAS/PFOA, facilidad de limpieza y
        opiniones verificables de usuarios). Nunca aceptamos pagos de marcas para alterar un análisis.
      </p>
    </SimplePage>
  );
}
