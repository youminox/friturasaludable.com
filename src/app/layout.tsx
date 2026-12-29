import type { Metadata } from "next";
import { ADSENSE_CLIENT, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import ClientEffects from "@/components/ClientEffects";
import ChatWidgetLoader from "@/components/ChatWidgetLoader";
import "./globals.css";
import AmazonClickTracker from "./AmazonClickTracker";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Freidoras de Aire Sin Tóxicos, Tiempos °C/°F y Comparativas`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: SITE_NAME,
    url: `${SITE_URL}/`,
    title: `${SITE_NAME} — Guías de Freidoras de Aire y Cocina Saludable`,
    description: SITE_TAGLINE,
    images: [
      {
        url: `${SITE_URL}/img/og-default.webp`,
        width: 1200,
        height: 675,
        alt: `${SITE_NAME} — Freidoras de Aire y Cocina Saludable`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Freidoras de Aire Sin Tóxicos y Tiempos °C/°F`,
    description: SITE_TAGLINE,
    images: [`${SITE_URL}/img/og-default.webp`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://googleads.g.doubleclick.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fundingchoicesmessages.google.com" crossOrigin="anonymous" />
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
        />
        <script
          async
          src="https://fundingchoicesmessages.google.com/i/pub-1070738569472471?ers=1"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){function signalGooglefcPresent(){if(!window.frames['googlefcPresent']){if(document.body){const iframe=document.createElement('iframe');iframe.style.cssText='width:0;height:0;border:none;z-index:-1000;left:-1000px;top:-1000px;display:none;';iframe.name='googlefcPresent';document.body.appendChild(iframe);}else{setTimeout(signalGooglefcPresent,0);}}}signalGooglefcPresent();})();",
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        {children}
        <ClientEffects />
        <ChatWidgetLoader />
              <AmazonClickTracker />
      </body>
    </html>
  );
}
