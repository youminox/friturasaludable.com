import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_DOMAIN, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "¡Hola! ¿Hablamos? — Contacto y Dirección Editorial",
  description: `Contacta con ${OWNER_NAME}, responsable de ${SITE_NAME} (${SITE_DOMAIN}), para consultas sobre freidoras de aire, correcciones o soporte.`,
  alternates: { canonical: `${SITE_URL}/hola-hablamos/` },
};

export default function HolaHablamosPage() {
  return (
    <SimplePage
      title="¡Hola! ¿Hablamos?"
      subtitle={`Canal directo de contacto con la dirección editorial de ${SITE_NAME}.`}
      path="/hola-hablamos/"
    >
      <h2>Responsable del Proyecto</h2>
      <p>
        Detrás de <strong>{SITE_NAME} ({SITE_DOMAIN})</strong> está{" "}
        <strong>{OWNER_NAME}</strong>, domiciliado en <strong>{OWNER_LOCATION}</strong>, especializado
        en proyectos digitales, comercio electrónico y guías prácticas de compra orientadas a
        maximizar la utilidad real para el lector.
      </p>
      <h2>¿Cómo Contactarnos?</h2>
      <p>
        Si deseas sugerir una comparativa de freidoras de aire, reportar una actualización técnica de
        un modelo, consultar sobre publicidad o ejercer tus derechos de protección de datos, escribe
        directamente a:
      </p>
      <ul>
        <li>
          <strong>Correo electrónico oficial:</strong>{" "}
          <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>
        </li>
        <li>
          <strong>Titular:</strong> {OWNER_NAME}
        </li>
        <li>
          <strong>Domicilio:</strong> {OWNER_LOCATION}
        </li>
      </ul>
      <p>
        Si buscas ayuda inmediata sobre qué capacidad en litros elegir o tiempos exactos en °C/°F,
        también puedes usar nuestro <strong>Asesor Air Fryer IA</strong> disponible en la esquina
        inferior derecha de cualquier página.
      </p>
    </SimplePage>
  );
}
