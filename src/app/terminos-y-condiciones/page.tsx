import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Términos y Condiciones de Uso",
  description: `Condiciones de acceso, uso editorial y limitaciones de responsabilidad de ${SITE_DOMAIN}.`,
  alternates: { canonical: `${SITE_URL}/terminos-y-condiciones/` },
};

export default function TerminosPage() {
  return (
    <SimplePage title="Términos y Condiciones de Uso" path="/terminos-y-condiciones/">
      <h2>1. Aceptación de los Términos</h2>
      <p>
        Al navegar y utilizar <strong>{SITE_DOMAIN}</strong> ({SITE_NAME}), propiedad de{" "}
        <strong>{OWNER_NAME}</strong>, domiciliado en <strong>{OWNER_LOCATION}</strong> (contacto:{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>), aceptas los presentes Términos y
        Condiciones de Uso.
      </p>

      <h2>2. Uso Correcto de la Plataforma</h2>
      <p>
        El usuario se compromete a utilizar los contenidos, calculadoras y el asistente IA de forma
        lícita y respetuosa, absteniéndose de realizar scraping abusivo, inyecciones maliciosas o
        reproducción no autorizada del contenido editorial.
      </p>

      <h2>3. Seguridad en Cocina y Enlaces Externos</h2>
      <p>
        Sigue siempre el manual oficial de seguridad eléctrica y limpieza del fabricante de tu
        freidora de aire o electrodoméstico. Los enlaces a comercios externos como Amazon se rigen
        por las condiciones de compra, envío y devolución del comercio correspondiente.
      </p>
    </SimplePage>
  );
}
