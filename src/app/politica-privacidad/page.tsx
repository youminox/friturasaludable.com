import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de Privacidad",
  description: `Información sobre tratamiento de datos personales, Google AdSense, Amazon Afiliados y chat IA en ${SITE_DOMAIN}.`,
  alternates: { canonical: `${SITE_URL}/politica-privacidad/` },
};

export default function PoliticaPrivacidadPage() {
  return (
    <SimplePage title="Política de Privacidad" path="/politica-privacidad/">
      <h2>1. Responsable del Tratamiento</h2>
      <p>
        El responsable del tratamiento de los datos recabados a través de{" "}
        <strong>{SITE_DOMAIN}</strong> ({SITE_NAME}) es <strong>{OWNER_NAME}</strong>, domiciliado en{" "}
        <strong>{OWNER_LOCATION}</strong>, con correo de contacto{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
      </p>

      <h2>2. Datos Recopilados y Finalidad</h2>
      <ul>
        <li>
          <strong>Navegación y publicidad (Google AdSense):</strong> Google y sus socios pueden usar
          cookies o identificadores para mostrar anuncios relevantes y medir el rendimiento. Puedes
          gestionar tus preferencias en la configuración de anuncios de Google.
        </li>
        <li>
          <strong>Asesor IA Online:</strong> cuando interactúas voluntariamente con el chat, se
          almacenan únicamente tus mensajes y un identificador técnico anónimo de sesión para
          mantener el contexto de la conversación y mejorar la calidad de las respuestas. No
          introduzcas datos sensibles ni financieros en el chat.
        </li>
        <li>
          <strong>Contacto por correo electrónico:</strong> si escribes a {OWNER_EMAIL}, tus datos se
          utilizan exclusivamente para responder a tu solicitud.
        </li>
      </ul>

      <h2>3. Derechos de los Usuarios</h2>
      <p>
        Puedes solicitar acceso, rectificación, supresión, limitación u oposición al tratamiento de
        tus datos personales escribiendo a <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>{" "}
        indicando tu solicitud.
      </p>
    </SimplePage>
  );
}
