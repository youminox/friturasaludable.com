import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso Legal",
  description: `Datos identificativos del titular, propiedad intelectual y condiciones legales de ${SITE_DOMAIN}.`,
  alternates: { canonical: `${SITE_URL}/aviso-legal/` },
};

export default function AvisoLegalPage() {
  return (
    <SimplePage title="Aviso Legal" path="/aviso-legal/">
      <h2>1. Datos Identificativos del Titular</h2>
      <p>
        En cumplimiento con el deber de información y transparencia digital, se hace constar que el
        sitio web <strong>{SITE_URL}</strong> ({SITE_NAME}) pertenece a{" "}
        <strong>{OWNER_NAME}</strong>, domiciliado en <strong>{OWNER_LOCATION}</strong>, con correo
        electrónico de contacto <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
      </p>

      <h2>2. Objeto del Sitio Web</h2>
      <p>
        {SITE_DOMAIN} ofrece guías informativas, tablas técnicas de cocción, recetas, herramientas de
        cálculo y comparativas de electrodomésticos y accesorios de cocina saludable. El acceso es
        gratuito para los usuarios.
      </p>

      <h2>3. Propiedad Intelectual e Industrial</h2>
      <p>
        Todos los textos, tablas, gráficos, código fuente, diseño editorial y fotografías propias
        publicadas en este dominio son propiedad de {OWNER_NAME} o se utilizan con licencia válida.
        Las marcas de terceros mencionadas (Cosori, Ninja, Cecotec, Philips, Xiaomi, Amazon, entre
        otras) pertenecen a sus respectivos propietarios y se citan exclusivamente con fines
        informativos y comparativos.
      </p>

      <h2>4. Exclusión de Responsabilidad</h2>
      <p>
        El titular revisa periódicamente la exactitud técnica de especificaciones, temperaturas y
        medidas, pero no garantiza la disponibilidad permanente ni los precios finales de productos
        enlazados en tiendas externas como Amazon, que pueden variar en tiempo real.
      </p>
    </SimplePage>
  );
}
