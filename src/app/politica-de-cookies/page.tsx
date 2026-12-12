import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de Cookies",
  description: `Uso de cookies técnicas, analíticas, publicitarias de Google AdSense y enlaces de afiliación en ${SITE_DOMAIN}.`,
  alternates: { canonical: `${SITE_URL}/politica-de-cookies/` },
};

export default function PoliticaCookiesPage() {
  return (
    <SimplePage title="Política de Cookies" path="/politica-de-cookies/">
      <h2>1. ¿Qué son las cookies?</h2>
      <p>
        Las cookies son pequeños archivos de texto que se almacenan en tu navegador al visitar{" "}
        <strong>{SITE_DOMAIN}</strong> (titularidad de <strong>{OWNER_NAME}</strong>, domiciliado en{" "}
        <strong>{OWNER_LOCATION}</strong>, email <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>)
        para garantizar el funcionamiento técnico y ofrecer contenido y anuncios pertinentes.
      </p>

      <h2>2. Tipos de Cookies Utilizadas</h2>
      <ul>
        <li>
          <strong>Cookies técnicas y de preferencia:</strong> permiten recordar el estado del chat
          anónimo o la tienda Amazon seleccionada (España o USA/Latam).
        </li>
        <li>
          <strong>Cookies publicitarias (Google AdSense):</strong> gestionadas por Google Ireland
          Limited / Google LLC para mostrar anuncios y evitar repeticiones excesivas.
        </li>
        <li>
          <strong>Cookies de afiliación (Amazon):</strong> al hacer clic en un enlace hacia Amazon.es
          o Amazon.com, Amazon puede instalar su propia cookie de seguimiento para atribuir la
          comisión de afiliado sin coste adicional para ti.
        </li>
      </ul>

      <h2>3. Cómo Desactivar o Eliminar Cookies</h2>
      <p>
        Puedes bloquear o eliminar las cookies en cualquier momento desde la configuración de tu
        navegador (Chrome, Safari, Firefox o Edge).
      </p>
    </SimplePage>
  );
}
