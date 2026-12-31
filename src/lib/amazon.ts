export const AMAZON_TAG_US = "charlielingan-20";
export const AMAZON_TAG_ES = "charlielingan-21";

export type AmazonStoreRegion = "ES" | "US";

export interface AmazonProductRecommendation {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  features: string[];
  categoryType: "airfryer" | "dual" | "oven" | "accessories" | "healthy" | "thermometer";
  queryES: string;
  queryUS: string;
  ctaLabel: string;
}

export function detectAmazonRegion(): AmazonStoreRegion {
  if (typeof window === "undefined") return "ES";
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const lang = (navigator.language || "").toLowerCase();
    if (
      tz.startsWith("Europe/Madrid") ||
      tz.startsWith("Atlantic/Canary") ||
      tz.startsWith("Europe/") ||
      lang === "es-es" ||
      lang.startsWith("ca") ||
      lang.startsWith("eu") ||
      lang.startsWith("gl")
    ) {
      return "ES";
    }
    return "US";
  } catch {
    return "US";
  }
}

export function buildAmazonSearchUrl(queryES: string, queryUS: string, region: AmazonStoreRegion): string {
  if (region === "ES") {
    return `https://www.amazon.es/s?k=${encodeURIComponent(queryES)}&tag=${AMAZON_TAG_ES}`;
  }
  return `https://www.amazon.com/s?k=${encodeURIComponent(queryUS || queryES)}&tag=${AMAZON_TAG_US}`;
}

export const FEATURED_AMAZON_CATALOG: Record<string, AmazonProductRecommendation> = {
  TURBOBLAZE: {
    id: "cosori-turboblaze",
    badge: "⭐ Mejor Calidad-Precio",
    title: "Cosori TurboBlaze 6 L con Motor DC Silencioso",
    subtitle: "5 velocidades de convección, rango de 30 °C a 230 °C y cesta cuadrada de gran aprovechamiento.",
    features: [
      "1725 W de potencia y calentamiento ultrarrápido sin ruido excesivo",
      "Apta para hornear, deshidratar, fermentar y freír sin aceite",
      "Rejilla y cesta libres de BPA/PFOA aptas para lavavajillas",
    ],
    categoryType: "airfryer",
    queryES: "Cosori TurboBlaze 6L freidora de aire",
    queryUS: "Cosori TurboBlaze 6qt Air Fryer",
    ctaLabel: "Ver precio en Amazon",
  },
  DUAL_ZONE: {
    id: "ninja-dual-zone",
    badge: "🏆 Top Doble Cesta Familiar",
    title: "Ninja Foodi MAX Dual Zone 9.5 L (Sync Finish)",
    subtitle: "Dos cajones independientes de 4.75 L para cocinar proteína y guarnición sincronizados.",
    features: [
      "2470 W de potencia y modo Max Crisp hasta 240 °C",
      "Función Sync Finish: dos temperaturas distintas, mismo minuto final",
      "Ideal para familias de 4 a 6 personas o batch cooking semanal",
    ],
    categoryType: "dual",
    queryES: "Ninja Foodi MAX Dual Zone AF400EU 9.5L",
    queryUS: "Ninja Foodi DualZone Air Fryer DZ401 10qt",
    ctaLabel: "Ver oferta en Amazon",
  },
  PHILIPS_AIRFRYER: {
    id: "philips-airfryer-xxl",
    badge: "🔥 Tecnología Rapid Air Estrella",
    title: "Philips Airfryer Serie 3000 / 5000 XL 6.2 L",
    subtitle: "Flujo de aire Rapid Air en estrella para un dorado uniforme con hasta un 90 % menos de grasa.",
    features: [
      "6.2 L de capacidad útil ideal para 3–5 raciones diarias",
      "Tecnología Rapid Air patentada y limpieza rápida apta para lavavajillas",
      "Fiabilidad histórica, control preciso de temperatura y baja emisión de olor",
    ],
    categoryType: "airfryer",
    queryES: "Philips Airfryer 6.2L freidora de aire",
    queryUS: "Philips Airfryer 6.2L XXL Rapid Air",
    ctaLabel: "Ver precio en Amazon",
  },
  GLASS_NO_PFAS: {
    id: "glass-air-fryer",
    badge: "🛡️ 100 % Libre de Teflón y PFAS",
    title: "Freidora de Aire con Cesta de Cristal Borosilicato",
    subtitle: "Cocción visible 360° sin recubrimientos sintéticos ni PTFE en contacto con los alimentos.",
    features: [
      "Bol de vidrio borosilicato ultrarresistente al calor",
      "Fácil limpieza a mano o en lavavajillas sin miedo a rayar",
      "Ideal para hogares que priorizan materiales inertes sin tóxicos",
    ],
    categoryType: "airfryer",
    queryES: "freidora de aire cristal borosilicato sin teflon",
    queryUS: "glass basket air fryer non toxic pfas free",
    ctaLabel: "Ver modelos de cristal en Amazon",
  },
  OIL_SPRAYER: {
    id: "glass-oil-sprayer",
    badge: "💧 Imprescindible Anti-Rayas",
    title: "Pulverizador de Aceite de Vidrio Oscuro Sin Propelentes",
    subtitle: "Niebla fina de AOVE o aceite de aguacate sin lecitina ni gases que dañan el antiadherente.",
    features: [
      "Botella de vidrio resistente con boquilla de abanico fino",
      "Dosificación controlada (~0.5 ml por pulsación)",
      "Evita la película gomosa amarillenta de los sprays comerciales",
    ],
    categoryType: "accessories",
    queryES: "pulverizador aceite vidrio spray freidora de aire",
    queryUS: "glass olive oil sprayer bottle for air fryer",
    ctaLabel: "Ver pulverizadores en Amazon",
  },
  THERMOMETER: {
    id: "instant-thermometer",
    badge: "🌡️ Punto Jugoso Garantizado",
    title: "Termómetro Digital de Cocina de Lectura en 2–3 Segundos",
    subtitle: "Clava el punto seguro en pollo (74 °C), salmón (63 °C) y carnes sin abrir ni secar.",
    features: [
      "Sonda plegable de acero inoxidable 304 con lectura instantánea",
      "Pantalla retroiluminada en °C y °F + cuerpo resistente al agua IP67",
      "Imán trasero para tenerlo siempre a mano junto a la freidora",
    ],
    categoryType: "thermometer",
    queryES: "termometro digital cocina lectura instantanea carne",
    queryUS: "instant read digital meat thermometer waterproof",
    ctaLabel: "Ver termómetros en Amazon",
  },
  CERAMIC_PAN: {
    id: "ceramic-pan-pfas-free",
    badge: "🌿 Cocina Sin Tóxicos",
    title: "Sartenes de Cerámica Natural y Acero Inoxidable Sin PFAS",
    subtitle: "Complemento ideal para tu freidora de aire en salteados, huevos y plancha sin PFOA.",
    features: [
      "Libres de PTFE, PFOA, plomo y cadmio",
      "Fondo difusor grueso apto para inducción, vitro y gas",
      "Calentamiento homogéneo con mínima cantidad de aceite",
    ],
    categoryType: "healthy",
    queryES: "sarten ceramica sin pfas pfoa induccion greenpan",
    queryUS: "pfas free ceramic frying pan non toxic induction",
    ctaLabel: "Ver sartenes sin PFAS en Amazon",
  },
};

export function inferRecommendationKey(text: string): keyof typeof FEATURED_AMAZON_CATALOG {
  const low = text.toLowerCase();
  if (/doble cesta|dual zone|horno|flexdrawer|twinfry|doublestack|20l|25l|12l/.test(low)) return "DUAL_ZONE";
  if (/cristal|vidrio|sin teflon|pfas|acero inoxidable/.test(low) && !/sarten/.test(low)) return "GLASS_NO_PFAS";
  if (/sarten|parrilla|deshidratador|vaporera|ollas/.test(low)) return "CERAMIC_PAN";
  if (/termometro|temperatura|pollo|salmon|carne|punto/.test(low)) return "THERMOMETER";
  if (/spray|pulverizador|aceite|molde|papel|accesorio|rejilla|limpiar|resistencia/.test(low)) return "OIL_SPRAYER";
  return "TURBOBLAZE";
}

export interface StarAirFryerItem {
  name: string;
  badge?: string;
  queryES: string;
  queryUS: string;
  specs?: Record<string, string>;
  idealFor?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
  asin?: string;
  image?: string;
  ctaLabel?: string;
}

export const HOME_STAR_AIRFRYERS: StarAirFryerItem[] = [
  {
    name: FEATURED_AMAZON_CATALOG.TURBOBLAZE.title,
    badge: FEATURED_AMAZON_CATALOG.TURBOBLAZE.badge,
    queryES: FEATURED_AMAZON_CATALOG.TURBOBLAZE.queryES,
    queryUS: FEATURED_AMAZON_CATALOG.TURBOBLAZE.queryUS,
    idealFor: "2 a 5 personas · Silencio y precisión térmica",
    summary: FEATURED_AMAZON_CATALOG.TURBOBLAZE.subtitle,
    specs: {
      Capacidad: "6 Litros",
      Potencia: "1725 W Motor DC",
      Rango: "30 °C – 230 °C",
      Cesta: "Cuadrada antiadherente",
    },
    pros: FEATURED_AMAZON_CATALOG.TURBOBLAZE.features.slice(0, 2),
    cons: ["Una sola cesta (para 2 platos distintos a la vez mejor Dual Zone)"],
  },
  {
    name: FEATURED_AMAZON_CATALOG.DUAL_ZONE.title,
    badge: FEATURED_AMAZON_CATALOG.DUAL_ZONE.badge,
    queryES: FEATURED_AMAZON_CATALOG.DUAL_ZONE.queryES,
    queryUS: FEATURED_AMAZON_CATALOG.DUAL_ZONE.queryUS,
    idealFor: "Familias de 4–6 personas y batch cooking",
    summary: FEATURED_AMAZON_CATALOG.DUAL_ZONE.subtitle,
    specs: {
      Capacidad: "9.5 L (2 × 4.75 L)",
      Potencia: "2470 W Max Crisp",
      Sincronía: "Sync & Match Finish",
      Rango: "40 °C – 240 °C",
    },
    pros: FEATURED_AMAZON_CATALOG.DUAL_ZONE.features.slice(0, 2),
    cons: ["Requiere algo más de ancho en la encimera (41.5 cm)"],
  },
  {
    name: FEATURED_AMAZON_CATALOG.PHILIPS_AIRFRYER.title,
    badge: FEATURED_AMAZON_CATALOG.PHILIPS_AIRFRYER.badge,
    queryES: FEATURED_AMAZON_CATALOG.PHILIPS_AIRFRYER.queryES,
    queryUS: FEATURED_AMAZON_CATALOG.PHILIPS_AIRFRYER.queryUS,
    idealFor: "Uso diario intensivo y dorado muy uniforme",
    summary: FEATURED_AMAZON_CATALOG.PHILIPS_AIRFRYER.subtitle,
    specs: {
      Capacidad: "6.2 Litros XL",
      Flujo: "Rapid Air Estrella",
      Limpieza: "Apta lavavajillas",
      Control: "Digital táctil",
    },
    pros: FEATURED_AMAZON_CATALOG.PHILIPS_AIRFRYER.features.slice(0, 2),
    cons: ["Diseño clásico ligeramente más profundo que modelos compactos"],
  },
];
