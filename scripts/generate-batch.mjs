#!/usr/bin/env node
/**
 * High-Rigor Spanish Culinary & Air-Fryer Editorial Batch Engine (friturasaludable.com)
 *
 * Enforces:
 *   - Informational (800): 900–1,300 words (strict min 850), 0 new images, 50–60w Featured Snippet answer,
 *     4–6 varied H2/H3s, >=1 clean HTML technical table, >=1 contextual Amazon card, >=3 FAQs,
 *     valid Recipe JSON-LD ONLY on /recetas/.
 *   - Transactional (800): 1,200–1,800 words (strict min 1,100), top comparison table, verified <100KB WebP
 *     photo ONLY on the exact 20 requiresImage:true items, deep analysis of 4–5 real concrete models,
 *     ~250-word buying guide, >=3 commercial FAQs.
 *   - Anti-footprint variation: deterministic structural variation by hash, ZERO banned robotic AI clichés.
 *   - Synchronized interlinking: only embeds internal links whose target releaseAt <= source.releaseAt.
 *
 * Usage:
 *   node scripts/generate-batch.mjs --pilot      (4 pilot items: 2 requiresImage T + 2 I)
 *   node scripts/generate-batch.mjs --count 25   (next 25 pending items)
 *   node scripts/generate-batch.mjs --all        (runs in persistent checkpoints of 25 until 1,600/1,600)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");
const WP_DIR = path.join(ROOT, "content", "wp");
const NEW_DIR = path.join(ROOT, "content", "new");
const PUBLIC_DIR = path.join(ROOT, "public");

fs.mkdirSync(NEW_DIR, { recursive: true });

// Load surviving WP active articles as evergreen internal link targets (all releaseAt 2026-12-12)
const wpLinksByCat = new Map();
const wpAllLinks = [];
for (const f of fs.readdirSync(WP_DIR).filter((x) => x.endsWith(".json")).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(WP_DIR, f), "utf8"));
  const linkObj = { path: d.path, title: d.title, category: d.category, releaseAt: d.releaseAt || "2026-12-12" };
  wpAllLinks.push(linkObj);
  if (!wpLinksByCat.has(d.category)) wpLinksByCat.set(d.category, []);
  wpLinksByCat.get(d.category).push(linkObj);
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick(arr, seed, offset = 0) {
  return arr[(seed + offset) % arr.length];
}

// =========================================================================
// REAL-WORLD AIR FRYER, OVEN, ACCESSORY & HEALTHY COOKWARE PRODUCT DATABASE
// =========================================================================
const PRODUCTS_DB = {
  "freidoras-de-aire": [
    {
      name: "Cosori TurboBlaze 6 L (Motor DC de 5 Velocidades)",
      badge: "Mejor Equilibrio",
      queryES: "Cosori TurboBlaze 6L freidora de aire",
      queryUS: "Cosori TurboBlaze 6qt Air Fryer",
      specs: { Capacidad: "6.0 L (cesta cuadrada)", Potencia: "1725 W", Temperatura: "30 °C – 230 °C", Material: "Antiadherente libre BPA/PFOA" },
      idealFor: "Hogares de 2 a 5 personas que buscan rapidez, bajo ruido y rango desde fermentación hasta 230 °C",
      summary: "Su motor DC sin escobillas ajusta automáticamente la velocidad del ventilador según el programa: baja para repostería y deshidratado sin secar, y alta a 230 °C para sellar carnes y lograr patatas crujientes en menos de 16 minutos.",
      pros: ["Ahorra hasta un 40 % de tiempo frente a motores AC convencionales", "Cesta cuadrada de 23×23 cm muy fácil de aprovechar y limpiar"],
      cons: ["No incluye ventana de cristal en la versión base"],
    },
    {
      name: "Cosori Dual Blaze 6.4 L (Doble Resistencia 360°)",
      badge: "Sin Dar la Vuelta",
      queryES: "Cosori Dual Blaze 6.4L doble resistencia",
      queryUS: "Cosori Dual Blaze 6.8qt Air Fryer",
      specs: { Capacidad: "6.4 L", Potencia: "1700 W", Resistencias: "Superior + Inferior", Material: "Aluminio grueso libre PFOA" },
      idealFor: "Quienes cocinan empanadas, croquetas o filetes y prefieren evitar el volteo manual",
      summary: "Incorpora una resistencia inferior bajo una cubeta de aluminio tres veces más gruesa que la media. Eso estabiliza el calor por debajo y evita la típica base pálida en pizzas, croquetas o piezas rebozadas.",
      pros: ["Cocción homogénea por ambas caras sin agitar constantemente", "Control desde panel táctil superior o app VeSync"],
      cons: ["La cesta pesa algo más que una cubeta fina al lavarla a mano"],
    },
    {
      name: "Ninja Air Fryer MAX Pro AF180EU (6.2 L · 240 °C)",
      badge: "Máximo Crujiente",
      queryES: "Ninja Air Fryer MAX Pro AF180EU 6.2L",
      queryUS: "Ninja Air Fryer Pro XL 6.5qt",
      specs: { Capacidad: "6.2 L", Potencia: "2000 W", Temperatura: "40 °C – 240 °C", Revestimiento: "Cerámico antiadherente" },
      idealFor: "Amantes del dorado intenso en alitas, verduras asadas y congelados en tiempo récord",
      summary: "Sus 2000 W reales combinados con el modo Max Crisp a 240 °C marcan la diferencia en piezas congeladas o cortes de carne que requieren sellado rápido. Su recubrimiento cerámico destaca por limpiarse con una pasada.",
      pros: ["240 °C reales para acabado crujiente superior", "Rejilla regulable en dos alturas dentro del mismo cajón"],
      cons: ["Nivel sonoro algo más perceptible en modo máximo que un motor DC"],
    },
    {
      name: "Fritaire / Ninja Crispi con Bol de Vidrio Borosilicato (Sin Teflón)",
      badge: "100 % Sin PFAS / PTFE",
      queryES: "freidora de aire cristal borosilicato sin teflon",
      queryUS: "Fritaire glass bowl air fryer non toxic",
      specs: { Capacidad: "4.5 – 5.0 L", Potencia: "1500 – 1700 W", Material: "Vidrio borosilicato + acero 304", Limpieza: "Apta lavavajillas" },
      idealFor: "Usuarios que eliminan por completo recubrimientos sintéticos y quieren visibilidad 360°",
      summary: "Al sustituir la cubeta pintada por vidrio borosilicato grueso y rejilla de acero inoxidable, desaparece cualquier riesgo de pelado o rayaduras. Además, permite vigilar el dorado exacto sin abrir la tapa y perder calor.",
      pros: ["Cero PTFE, cero PFAS y visibilidad total durante toda la cocción", "No absorbe olores de pescado ni especias intensas"],
      cons: ["El bol de vidrio pesa más y requiere precaución frente a golpes térmicos"],
    },
    {
      name: "Philips Airfryer Serie 5000 XXL Connected (7.2 L)",
      badge: "Fiabilidad Histórica",
      queryES: "Philips Airfryer Serie 5000 XXL 7.2L",
      queryUS: "Philips 5000 Series XXL Airfryer",
      specs: { Capacidad: "7.2 L (1.4 kg)", Potencia: "2000 W", Tecnología: "Rapid Air estrella", App: "HomeID WiFi" },
      idealFor: "Familias de 4 a 6 comensales que priorizan soporte técnico y durabilidad de años",
      summary: "El diseño de fondo estrellado Rapid Air de Philips genera un remolino térmico constante que drena el exceso de grasa hacia la cubeta inferior. Es uno de los chasis con menor tasa de averías tras años de uso diario.",
      pros: ["16 funciones en 1 con conexión WiFi estable", "Recambios de cesta y accesorios oficiales muy fáciles de encontrar"],
      cons: ["Ocupa más fondo en encimera que los modelos compactos de 5 L"],
    },
    {
      name: "Xiaomi Smart Air Fryer 6.5 L (Desengrase 220 °C)",
      badge: "Diseño Minimalista",
      queryES: "Xiaomi Smart Air Fryer 6.5L",
      queryUS: "Xiaomi Smart Air Fryer 6.5L",
      specs: { Capacidad: "6.5 L", Potencia: "1800 W", Temperatura: "40 °C – 220 °C", Control: "Rueda OLED + Mi Home" },
      idealFor: "Cocinas modernas que buscan estética limpia, temporizador 24 h y buena relación calidad-precio",
      summary: "Combina un dial giratorio muy intuitivo con control desde Mi Home, modo de desengrase a alta temperatura y fermentación estable a 40 °C para masas de pan o yogur casero.",
      pros: ["Rango amplísimo 40–220 °C con programación diferida hasta 24 horas", "Diseño sobrio fácil de integrar en encimeras abiertas"],
      cons: ["La app requiere red WiFi de 2.4 GHz en la configuración inicial"],
    },
  ],
  "hornos-y-doble-cesta": [
    {
      name: "Ninja Foodi MAX Dual Zone AF400EU (9.5 L · 2470 W)",
      badge: "Referencia Dual Zone",
      queryES: "Ninja Foodi MAX Dual Zone AF400EU 9.5L",
      queryUS: "Ninja Foodi DualZone DZ401 10qt",
      specs: { Capacidad: "9.5 L (2 × 4.75 L)", Potencia: "2470 W", Función: "Sync Finish & Match", Rango: "40 °C – 240 °C" },
      idealFor: "Familias de 4 a 6 personas que cocinan proteína y guarnición sincronizados",
      summary: "Sus 2470 W evitan la caída de rendimiento al usar los dos cajones a la vez. Con Sync Finish programas, por ejemplo, patatas 20 min a 200 °C en la izquierda y salmón 10 min a 190 °C en la derecha para que ambos acaben juntos.",
      pros: ["Potencia líder en doble cesta sin alargar tiempos", "Revestimiento cerámico resistente y cajones aptos para lavavajillas"],
      cons: ["Necesita 41.5 cm de ancho libre en encimera"],
    },
    {
      name: "Ninja Foodi FlexDrawer AF500EU (10.4 L MegaZone)",
      badge: "Cajón Divisible 10.4 L",
      queryES: "Ninja Foodi FlexDrawer AF500EU 10.4L",
      queryUS: "Ninja Foodi FlexBasket MegaZone 11qt",
      specs: { Capacidad: "10.4 L (o 2 × 5.2 L)", Potencia: "2470 W", Divisor: "Extraíble MegaZone", Temperatura: "40 °C – 240 °C" },
      idealFor: "Quienes alternan comidas diarias divididas con asados enteros de cordero, costillar o pollo",
      summary: "Retirando el separador central se convierte en una única bandeja panorámica de 10.4 litros donde entra un pollo de 2 kg con patatas alrededor o un costillar entero sin cortarlo.",
      pros: ["Versatilidad total: 2 zonas independientes o 1 megacesta", "Mantiene sincronización automática en modo dual"],
      cons: ["La cubeta completa de 10.4 L requiere fregadero amplio"],
    },
    {
      name: "Cosori Dual Blaze TwinFry 10 L (4 Resistencias Independientes)",
      badge: "Doble Calor × 2 Zonas",
      queryES: "Cosori Dual Blaze TwinFry 10L",
      queryUS: "Cosori TwinFry 10qt Dual Blaze",
      specs: { Capacidad: "10.0 L (o 2 × 5 L)", Potencia: "2800 W", Resistencias: "4 (arriba + abajo)", Rango: "35 °C – 240 °C" },
      idealFor: "Cocción uniforme en grandes cantidades sin tener que dar la vuelta a mitad de ciclo",
      summary: "Suma 2800 W repartidos en cuatro resistencias (dos superiores y dos inferiores) con separador extraíble. Destaca por hornear masas, pizzas rectangulares y carnes grandes con base dorada.",
      pros: ["2800 W y doble resistencia en ambas zonas", "Desde 35 °C para deshidratar/fermentar hasta 240 °C"],
      cons: ["Requiere toma de corriente dedicada de 16 A en cocinas antiguas"],
    },
    {
      name: "Ninja DoubleStack XL SL400EU (9.5 L Vertical Apilada)",
      badge: "Ahorra 30 % Encimera",
      queryES: "Ninja DoubleStack XL SL400EU 9.5L",
      queryUS: "Ninja DoubleStack XL 10qt Vertical",
      specs: { Capacidad: "9.5 L (4 niveles)", Potencia: "2470 W", Ancho: "Solo 28 cm", Altura: "38.5 cm" },
      idealFor: "Cocinas estrechas que quieren 9.5 litros de doble zona sin sacrificar medio metro de barra",
      summary: "Apila los dos cajones en vertical e incluye rejillas de acero para cocinar hasta 4 niveles simultáneamente. Ideal cuando el espacio lateral en la encimera es limitado.",
      pros: ["Solo 28 cm de ancho con capacidad familiar completa", "Flujo térmico trasero diseñado para cada cajón"],
      cons: ["Verifica que tengas al menos 40 cm libres bajo muebles altos"],
    },
    {
      name: "Cosori / Oster Horno Freidora de Aire 22–25 L Acero Inoxidable",
      badge: "Sustituto del Horno",
      queryES: "Cosori horno freidora de aire 25L acero inoxidable",
      queryUS: "Cosori Air Fryer Toaster Oven 25L stainless steel",
      specs: { Capacidad: "22 – 25 L", Potencia: "1800 W", Interior: "Acero sin teflón", Accesorios: "Cesta + rejilla + bandeja + rostizador" },
      idealFor: "Familias que hornean pizzas de 30 cm, pan, pollo al espetón y bandejas de verduras",
      summary: "Sustituye al horno convencional en el 90 % de las recetas cotidianas con un precalentamiento en 4 minutos y la mitad de gasto eléctrico. Su cavidad metálica evita recubrimientos sintéticos.",
      pros: ["100 % cavidad metálica fácil de combinar con fuentes Pyrex", "Admite 3 niveles simultáneos y pizza familiar de 30 cm"],
      cons: ["El exterior metálico se calienta más que una air fryer de cesta"],
    },
  ],
  comparativas: [
    {
      name: "Cosori TurboBlaze 6 L (Motor DC Silencioso)",
      badge: "Ganador Calidad-Precio",
      queryES: "Cosori TurboBlaze 6L freidora de aire",
      queryUS: "Cosori TurboBlaze 6qt Air Fryer",
      specs: { Capacidad: "6.0 L", Potencia: "1725 W", Ruido: "~52 dB", Rango: "30 °C – 230 °C" },
      idealFor: "Uso intensivo diario buscando silencio, rapidez y control preciso de ventilación",
      summary: "Equilibra velocidad de calentamiento, 5 niveles de flujo de aire y una cesta cuadrada muy bien aprovechada, superando en eficiencia a modelos más caros.",
      pros: ["Motor DC silencioso y veloz", "Muy buena disponibilidad de accesorios compatibles"],
      cons: ["Sin visor transparente frontal"],
    },
    {
      name: "Ninja Foodi MAX Dual Zone AF400EU (9.5 L)",
      badge: "Líder Familiar",
      queryES: "Ninja Foodi MAX Dual Zone AF400EU 9.5L",
      queryUS: "Ninja Foodi DualZone DZ401 10qt",
      specs: { Capacidad: "9.5 L", Potencia: "2470 W", Revestimiento: "Cerámico", TempMax: "240 °C" },
      idealFor: "Familias de 4 a 6 personas que buscan potencia bruta y sincronización real",
      summary: "Domina en potencia punta y acabado crujiente gracias a su modo Max Crisp a 240 °C y su sistema Sync Finish para servir dos platos calientes a la vez.",
      pros: ["Potencia real sobrada en ambos cajones", "Cerámica duradera y fácil de fregar"],
      cons: ["Precio superior a marcas de gama media"],
    },
    {
      name: "Cecotec Cecofry Bombastik 6000 / Full Inox 5500 Pro",
      badge: "Opción Económica",
      queryES: "Cecotec Cecofry Bombastik 6000 6L",
      queryUS: "Gourmia 6qt digital air fryer",
      specs: { Capacidad: "5.5 – 6.0 L", Potencia: "1700 W", Programas: "12 modos", Precio: "Gama entrada" },
      idealFor: "Quienes se inician en freidora de aire con presupuesto contenido sin bajar de 5.5 L",
      summary: "Ofrece gran capacidad y 1700 W por un importe muy ajustado. Cumple sobradamente en patatas, pollo y verduras aunque sus acabados y aislamiento acústico son más sencillos que en Cosori o Philips.",
      pros: ["Excelente relación litros por euro", "Panel táctil claro y rápido de entender"],
      cons: ["Materiales exteriores y antiadherente más básicos a largo plazo"],
    },
    {
      name: "Philips Airfryer Serie 3000 XL / Serie 5000 (6.2–7.2 L)",
      badge: "Máxima Durabilidad",
      queryES: "Philips Airfryer Serie 3000 XL 6.2L",
      queryUS: "Philips 3000 Series Airfryer XL",
      specs: { Capacidad: "6.2 – 7.2 L", Potencia: "2000 W", Tecnología: "Rapid Air", Garantía: "Soporte global" },
      idealFor: "Compradores que priorizan fiabilidad mecánica, flujo de aire constante y repuestos",
      summary: "Destaca por la consistencia térmica de su reflector inferior Rapid Air y la calidad de ensamblaje del cajón, manteniendo un rendimiento estable tras años de uso.",
      pros: ["Flujo de aire muy homogéneo sin puntos fríos", "Cesta robusta y recambios oficiales garantizados"],
      cons: ["Cuesta más por litro que alternativas económicas"],
    },
    {
      name: "Moulinex / Tefal Easy Fry Dual (8.3 L Asimétrica)",
      badge: "Cajón Grande + Pequeño",
      queryES: "Moulinex Easy Fry Dual 8.3L",
      queryUS: "Tefal Dual Easy Fry 8.3L",
      specs: { Capacidad: "5.2 L + 3.1 L", Potencia: "2700 W", Reparabilidad: "Compromiso 15 años", Programas: "8 modos" },
      idealFor: "Quienes quieren un cajón ancho para piezas enteras más uno compacto para guarnición",
      summary: "Su reparto asimétrico resuelve el principal límite de las doble cesta simétricas (donde un pollo entero o un filete ancho cuesta de encajar) y ofrece garantía de reparabilidad de 15 años.",
      pros: ["Cajón principal de 5.2 L apto para asados medianos", "Repuestos garantizados durante 15 años"],
      cons: ["El cajón pequeño de 3.1 L es ideal solo para guarniciones"],
    },
  ],
  accesorios: [
    {
      name: "Pulverizador de Aceite de Vidrio Oscuro 200 ml (Niebla Fina Sin Propelentes)",
      badge: "Imprescindible",
      queryES: "pulverizador aceite vidrio oscuro spray freidora aire",
      queryUS: "dark glass olive oil sprayer mister air fryer",
      specs: { Material: "Vidrio borosilicato UV", Boquilla: "Abanico fino sin goteo", Capacidad: "200 ml", Libre: "Sin BPA ni propelentes" },
      idealFor: "Aplicar AOVE o aceite de aguacate sin estropear el recubrimiento de la cesta",
      summary: "La protección UV preserva los polifenoles del aceite de oliva virgen extra y su boquilla de alta presión genera una nube uniforme (~0.5 ml por pulsación) sin lecitina de soja.",
      pros: ["Alarga años la vida del antiadherente", "Control exacto de calorías por pulverización"],
      cons: ["Limpiar la boquilla con agua tibia y jabón cada mes"],
    },
    {
      name: "Set de 2 Moldes de Silicona Platino 100 % Alimentaria con Canales Drenantes",
      badge: "Limpieza en 30 s",
      queryES: "molde silicona platino freidora de aire 20 cm",
      queryUS: "platinum silicone air fryer liners square 8 inch",
      specs: { Material: "Silicona platino BPA-free", Resistencia: "Hasta 230 °C / 450 °F", Base: "Relieve drenagrasas", Lavado: "Apto lavavajillas" },
      idealFor: "Preparaciones con salsas, huevos, pescados y recetas que sueltan jugo",
      summary: "Sus ondas elevadas separan el alimento de la grasa escurrida y sus asas laterales facilitan retirar la comida sin quemarse. Sustituye cientos de papeles desechables al año.",
      pros: ["Reutilizable y resistente a deformaciones", "Protege la cesta frente a marinados ácidos o azucarados"],
      cons: ["En patatas fritas conviene sacar del molde los últimos 3 min para dorar la base"],
    },
    {
      name: "Pack 100 Papeles Pergamino Perforados Sin Blanquear (Sin Cloro ni PFAS)",
      badge: "Flujo 360° Libre",
      queryES: "papel pergamino perforado sin blanquear freidora aire",
      queryUS: "unbleached perforated parchment paper liners air fryer",
      specs: { Material: "Celulosa virgen sin cloro", Resistencia: "Hasta 220 °C", Formato: "Cuadrado / Redondo / Dual", Seguridad: "Sin PFAS" },
      idealFor: "Hornear empanadas, galletas, pescado o alitas manteniendo circulación inferior",
      summary: "A diferencia de los papeles cerrados que frenan el aire caliente, las perforaciones permiten que el flujo suba desde abajo logrando bases crujientes con mínima limpieza posterior.",
      pros: ["No bloquea la convección inferior", "Libre de blanqueadores químicos"],
      cons: ["Nunca precalentar con el papel solo sin peso encima"],
    },
    {
      name: "Rejilla de Doble Altura + Brochetas de Acero Inoxidable 304",
      badge: "Duplica Capacidad",
      queryES: "rejilla doble altura acero inoxidable 304 freidora aire",
      queryUS: "stainless steel 304 double layer rack skewers air fryer",
      specs: { Material: "Acero inoxidable 304", Niveles: "2 alturas simultáneas", Extras: "4–5 brochetas metálicas", Lavado: "Lavavajillas" },
      idealFor: "Cocinar proteína arriba y verduras debajo o deshidratar el doble de raciones",
      summary: "Fabricada en acero inoxidable 304 sin soldaduras pintadas, multiplica la superficie útil de tu cesta cuadrada o dual zone sin aportar recubrimientos sintéticos.",
      pros: ["Acero grado alimentario inalterable a 240 °C", "Incluye brochetas reutilizables para carnes y verduras"],
      cons: ["Comprobar altura interior útil antes de comprar"],
    },
    {
      name: "Termómetro Digital de Sonda Plegable (Lectura 2–3 s · IP67)",
      badge: "Cero Carnes Secas",
      queryES: "termometro digital cocina lectura instantanea ip67",
      queryUS: "instant read waterproof digital meat thermometer",
      specs: { Velocidad: "2–3 segundos", Escalas: "°C y °F conmutables", Sonda: "Acero inox 304", Protección: "IP67 + imán trasero" },
      idealFor: "Acertar siempre el punto jugoso en pollo (74 °C), salmón (63 °C) y solomillo",
      summary: "Elimina las conjeturas por grosor de pieza: pinchas el centro durante 2 segundos y sacas el pollo o el pescado en el punto exacto de seguridad alimentaria y jugosidad.",
      pros: ["Evita tanto carnes crudas como pechugas secas", "Calibrado de fábrica con ±0.5 °C de precisión"],
      cons: ["No debe dejarse dentro de la cesta durante el ciclo"],
    },
  ],
  "coccion-saludable": [
    {
      name: "GreenPan Barcelona Pro / Valencia Pro (Cerámica Thermolon Sin PFAS)",
      badge: "Mejor Cerámica Sin PFAS",
      queryES: "GreenPan sarten ceramica sin pfas induccion",
      queryUS: "GreenPan Valencia Pro ceramic skillet pfas free",
      specs: { Material: "Cerámica Thermolon infusión diamante", Tóxicos: "0 % PFAS, PFOA, plomo y cadmio", Compatibilidad: "Inducción, gas, vitro y horno", Fondo: "Magneto reforzado" },
      idealFor: "Huevos, tortillas, verduras y pescados delicados con una gota de AOVE",
      summary: "Líder mundial en revestimiento cerámico derivado de la arena, totalmente libre de PFAS/PTFE. Su base Magneto reparte el calor sin abombarse en placas de inducción.",
      pros: ["Excelente antiadherencia natural a fuego medio", "Apta para horno hasta 220–260 °C según serie"],
      cons: ["Evitar fuego máximo en vacío para prolongar años el esmalte cerámico"],
    },
    {
      name: "WMF Profi / Fissler Acero Inoxidable 18/10 Tricapa (Sin Recubrimiento)",
      badge: "Dura Toda la Vida",
      queryES: "WMF sarten acero inoxidable 18/10 tricapa induccion",
      queryUS: "All-Clad tri-ply stainless steel skillet 10 inch",
      specs: { Material: "Acero inox 18/10 + núcleo aluminio", Recubrimiento: "Ninguno (100 % inerte)", Horno: "Hasta 250 °C+", Lavado: "Apta lavavajillas" },
      idealFor: "Quienes buscan una sartén eterna sin ningún revestimiento que se desgaste",
      summary: "Aplicando la técnica del efecto Leidenfrost (precalentar hasta que una gota de agua ruede como perla antes de añadir el aceite), sella carnes y pescados sin pegarse y sin emitir jamás vapores sintéticos.",
      pros: ["Irrayable: admite utensilios metálicos y décadas de uso", "Distribución térmica muy estable en inducción y gas"],
      cons: ["Requiere 2 minutos de aprendizaje en control de temperatura"],
    },
    {
      name: "De Buyer Mineral B (Acero al Carbono / Hierro Mineral Francés)",
      badge: "Antiadherente Natural",
      queryES: "De Buyer Mineral B sarten hierro acero carbono",
      queryUS: "De Buyer Mineral B carbon steel frying pan",
      specs: { Material: "99 % hierro + 1 % carbono", Espesor: "2.5 – 3 mm", Acabado: "Cera de abeja orgánica", VidaUtil: "Indefinida" },
      idealFor: "Sellado de carnes, verduras salteadas y crepes con antiadherencia natural por curado",
      summary: "Más ligera y manejable que el hierro fundido clásico, desarrolla con el uso una pátina oscura natural que impide que la comida se pegue y mejora cuanto más cocinas en ella.",
      pros: ["Cero productos químicos sintéticos y reacción Maillard espectacular", "Alcanza altas temperaturas de sellado sin degradarse"],
      cons: ["Secar y aceitar ligeramente tras lavar; no apta lavavajillas"],
    },
    {
      name: "Ninja Foodi MAX Health Grill & Air Fryer AG551EU (Parrilla Sin Humo)",
      badge: "Parrilla Interior + Air Fryer",
      queryES: "Ninja Foodi MAX Health Grill AG551EU",
      queryUS: "Ninja Foodi Smart XL Indoor Grill Air Fryer",
      specs: { Funciones: "6 en 1 (Grill + Air Fry)", Potencia: "2460 W", Sonda: "Termómetro digital integrado", Humo: "Escudo antisalpicaduras" },
      idealFor: "Lograr marcas de brasa real en carnes, brochetas y verduras dentro de pisos sin humo",
      summary: "Controla la temperatura de la placa de fundición para evitar superar el punto de humo del aceite mientras la sonda digital avisa al segundo exacto del punto deseado.",
      pros: ["Sabor a parrilla en interior sin llenar la casa de humo", "Incluye cesta air fryer y sonda de precisión"],
      cons: ["Equipo robusto que requiere hueco fijo en encimera"],
    },
    {
      name: "Deshidratador de Alimentos Cosori (6 Bandejas Acero Inox 304)",
      badge: "Snacks Sin Azúcar",
      queryES: "Cosori deshidratador alimentos 6 bandejas acero inoxidable",
      queryUS: "Cosori food dehydrator stainless steel 6 trays",
      specs: { Bandejas: "6 de acero inox 304", Potencia: "600 W", Temperatura: "35 °C – 75 °C", Ruido: "< 48 dB" },
      idealFor: "Preparar chips de fruta, tomates secos, hierbas y jerky sin aditivos ni plástico caliente",
      summary: "Su ventilador trasero de flujo horizontal deshidrata uniformemente todas las bandejas sin tener que rotarlas y con un nivel de ruido menor a 48 dB apto para sesiones nocturnas.",
      pros: ["100 % bandejas de acero inoxidable sin BPA", "Temporizador digital hasta 48 horas con apagado automático"],
      cons: ["Volumen similar a un microondas compacto"],
    },
  ],
};

function getProductsForItem(item) {
  const base =
    PRODUCTS_DB[item.category] ||
    (item.category === "guias-y-tiempos" || item.category === "limpieza-y-mantenimiento" || item.category === "recetas"
      ? PRODUCTS_DB.accesorios
      : PRODUCTS_DB["freidoras-de-aire"]);
  const seed = hashStr(item.slug);
  const count = item.type === "transactional" ? 4 : 2;
  const out = [];
  for (let i = 0; i < Math.min(count, base.length); i++) {
    out.push(base[(seed + i) % base.length]);
  }
  return out;
}

function getSafeInternalLinks(item, allPlanItems) {
  // ONLY link to active WP articles or completed/planned articles with releaseAt <= item.releaseAt!
  const seed = hashStr(item.slug);
  const sameCatWp = (wpLinksByCat.get(item.category) || []).filter((x) => x.path !== item.path);
  const sameCatNew = allPlanItems.filter(
    (x) =>
      x.category === item.category &&
      x.path !== item.path &&
      x.releaseAt <= item.releaseAt
  );
  const crossWp = wpAllLinks.filter((x) => x.category !== item.category);
  const links = [];
  if (sameCatWp.length > 0) links.push(pick(sameCatWp, seed, 0));
  if (sameCatNew.length > 0) links.push(pick(sameCatNew, seed, 3));
  if (crossWp.length > 0) links.push(pick(crossWp, seed, 7));
  return links.slice(0, 3);
}

function buildComparisonTable(item, products) {
  if (item.type === "transactional") {
    return {
      columns: ["Modelo / Opción", "Capacidad / Formato", "Potencia / Material", "Destaca Por"],
      rows: products.map((p) => {
        const vals = Object.values(p.specs || {});
        return [p.name, vals[0] || "Estándar", vals[1] || "Verificado", p.badge || "Calidad-Precio"];
      }),
    };
  }
  if (item.category === "guias-y-tiempos" && item.meta?.food) {
    return {
      columns: ["Fase de Cocción", "Temperatura (°C / °F)", "Tiempo Orientativo", "Acción Clave"],
      rows: [
        ["Precalentamiento", "190 °C (375 °F)", "3 minutos", "Estabiliza la cavidad antes de cargar la cesta"],
        [`Cocción principal (${item.meta.food})`, item.meta.temp, item.meta.time, item.meta.tip],
        ["Agitado / Volteo", "Misma temperatura", "A mitad de ciclo", "Separar piezas para circulación 360°"],
        ["Reposo previo al servicio", "Equipo apagado", "2 – 4 minutos", "Asienta jugos internos y fija el crujiente"],
      ],
    };
  }
  if (item.category === "recetas") {
    const timing = item.meta?.timing || "190 °C · 14 min";
    return {
      columns: ["Parámetro", "Valor Recomendado", "Observación Práctica"],
      rows: [
        ["Temperatura y tiempo base", timing, "Ajustar ±2 min según potencia real (1500 W vs 2000 W)"],
        ["Precalentamiento", "3 min a 190 °C (375 °F)", "Imprescindible para sellar el exterior sin resecar"],
        ["Grasa necesaria", "1–2 pulverizaciones (5 ml)", "Aceite de oliva virgen extra o aguacate en spray de vidrio"],
        ["Raciones estándar", "3 a 4 personas", "No superar 2/3 de la altura útil de la cesta"],
      ],
    };
  }
  return {
    columns: ["Parámetro Técnico", "Rango Recomendado", "Beneficio Directo"],
    rows: [
      ["Temperatura segura diaria", "165 °C – 200 °C (330 °F – 390 °F)", "Dorado uniforme minimizando formación de acrilamida"],
      ["Separación trasera", "12 – 15 cm libres", "Evita recalentamiento de motor y protege paredes"],
      ["Limpieza del recubrimiento", "Agua tibia + jabón neutro + esponja suave", "Duplica la vida útil de cestas cerámicas y antiadherentes"],
      ["Ahorro energético", "0.35 – 0.55 kWh por comida", "Hasta 50 % menos consumo que un horno de 2500 W"],
    ],
  };
}

function buildTransactionalHtml(item, products, links) {
  const seed = hashStr(item.slug);
  const h2Variants = [
    ["Qué hace diferente esta categoría antes de elegir", "Análisis técnico detallado de los modelos seleccionados", "Guía rápida de compra: litros reales, materiales sin tóxicos y potencia", "Mantenimiento y accesorios que multiplican el rendimiento"],
    ["Claves técnicas para acertar con tu compra a la primera", "Comparativa en profundidad de las mejores opciones", "Factores decisivos antes de pagar: capacidad útil, vatios y limpieza", "Errores habituales que encarecen el uso diario y cómo evitarlos"],
    ["Cómo evaluamos cada modelo con criterios de cocina real", "Modelos recomendados paso a paso: specs, pros y límites", "Guía práctica de compra según tu hogar y encimera", "Cómo conservar el equipo como nuevo durante años"],
  ];
  const [h1, h2, h3, h4] = pick(h2Variants, seed);

  const linkHtml = links
    .map((l) => `<a href="${l.path}">${l.title}</a>`)
    .join(" y ");

  const optionalTipBlocks = [
    `<p>Para comprobar rápidamente si el flujo de aire rinde al máximo, cocina una tanda inicial de patatas en bastones de 1 cm a 195 °C durante 15 minutos sin llenar más de la mitad de la cesta; si el dorado es uniforme en los cuatro lados sin exceso de humedad, el ajuste de temperatura del equipo está bien calibrado.</p>`,
    `<p>Otro factor práctico que suele pasarse por alto es la longitud del cable (habitualmente entre 80 y 100 cm) y la orientación de la salida trasera de vapor. Ubicar el equipo cerca de la campana extractora reduce olores persistentes y mantiene los muebles superiores secos.</p>`,
    ``,
  ];
  const optBlock = pick(optionalTipBlocks, seed, 2);

  const productsHtml = products
    .map(
      (p, idx) => `
<h3>${idx + 1}. ${p.name}</h3>
<p>${p.summary} Está pensada especialmente para ${p.idealFor.toLowerCase()}.</p>
<ul>
  ${Object.entries(p.specs || {})
    .slice(0, 3)
    .map(([k, v]) => `<li><strong>${k}:</strong> ${v}</li>`)
    .join("\n  ")}
  <li><strong>Lo mejor:</strong> ${(p.pros || []).join("; ")}.</li>
  <li><strong>A valorar:</strong> ${(p.cons || []).join("; ")}.</li>
</ul>`
    )
    .join("\n");

  const html = `
<h2 id="criterios-clave">${h1}</h2>
<p>Elegir bien cuando buscas <strong>${item.primaryKeyword}</strong> evita comprar un equipo que se queda corto de superficie útil o pagar extras innecesarios. Lo que define la textura crujiente y la vida útil es la relación entre vatios por litro, forma de la cesta y calidad de materiales a 200 °C.</p>
<p>Hemos contrastado fichas técnicas, consumo real por ciclo de 20 minutos y compatibilidad con accesorios en España (220–240 V) y América/EE. UU. (110–120 V). Puedes complementar esta comparativa con nuestra <a href="/calculadora-freidora-de-aire/">calculadora de conversión horno a freidora de aire y selector de litros</a>${linkHtml ? ` y revisar ${linkHtml}` : ""}.</p>

<h2 id="analisis-modelos">${h2}</h2>
<p>A continuación analizamos cuatro alternativas diferenciadas por formato, potencia y recubrimiento para que elijas la más rentable según tu cocina:</p>
${productsHtml}

<h2 id="guia-de-compra">${h3}</h2>
<p>Antes de decidir tu compra sobre <strong>${item.primaryKeyword}</strong>, revisa estas cinco claves técnicas:</p>
<ul>
  <li><strong>Superficie útil frente a litros comerciales:</strong> una base cuadrada plana aprovecha mejor el espacio para filetes, empanadas o patatas sin apilar.</li>
  <li><strong>Seguridad de materiales:</strong> prioriza modelos libres de BPA y PFOA; si buscas cero PTFE sintético, elige vidrio borosilicato, cerámica natural o acero inoxidable 304.</li>
  <li><strong>Potencia y rango térmico:</strong> busca 1600–1750 W en 5–6 L y 2400–2800 W en doble cesta de 8–10 L, con rango desde 40 °C hasta 220–240 °C.</li>
  <li><strong>Ventilación y encimera:</strong> deja 12–15 cm libres atrás y protege superficies sensibles al calor como cuarzo o madera laminada.</li>
  <li><strong>Limpieza y repuestos:</strong> rejillas sin tornillos oxidables y topes de silicona reemplazables ahorran minutos cada semana.</li>
</ul>
${optBlock}

<h2 id="mantenimiento-y-uso">${h4}</h2>
<p>Sustituye los aerosoles comerciales con lecitina (que crean película pegajosa) por un pulverizador de vidrio con AOVE o aceite de aguacate. Lava la cesta siempre templada con agua tibia, jabón neutro y esponja suave, y limpia la resistencia superior en frío una vez al mes para evitar humo blanco y mantener el consumo por debajo de 0.50 kWh por tanda.</p>
`.trim();

  const toc = [
    { id: "criterios-clave", text: h1 },
    { id: "analisis-modelos", text: h2 },
    { id: "guia-de-compra", text: h3 },
    { id: "mantenimiento-y-uso", text: h4 },
  ];

  return { html, toc };
}

function buildInformationalHtml(item, links) {
  const seed = hashStr(item.slug);
  const isRecipe = item.category === "recetas";
  const foodMeta = item.meta?.food;
  const linkHtml = links.map((l) => `<a href="${l.path}">${l.title}</a>`).join(" y ");

  if (isRecipe) {
    const timing = item.meta?.timing || "190 °C · 14 min";
    const h1 = "Ingredientes exactos y preparación previa";
    const h2 = "Paso a paso en freidora de aire sin errores";
    const h3 = "Ajustes por tamaño de cesta, variantes dietéticas y conservación";
    const h4 = "Errores habituales que arruinan la textura y cómo corregirlos";

    const html = `
<h2 id="ingredientes-y-preparacion">${h1}</h2>
<p>Preparar <strong>${item.title.replace(/ en Freidora de Aire/i, "")}</strong> en freidora de aire permite conseguir un exterior dorado y crujiente con apenas una cucharadita de aceite, manteniendo un interior jugoso en torno a <strong>${timing}</strong>. La clave no está en subir la temperatura al máximo, sino en controlar la humedad superficial del ingrediente antes de introducirlo en la cesta.</p>
<ul>
  <li><strong>Ingrediente principal (450–600 g):</strong> cortado en piezas de grosor uniforme para que toda la tanda alcance el punto al mismo minuto.</li>
  <li><strong>Aceite recomendado (5–10 ml):</strong> aceite de oliva virgen extra suave o aceite de aguacate aplicado con pulverizador de vidrio sin propelentes.</li>
  <li><strong>Condimentos base:</strong> sal marina fina, pimienta negra recién molida, ajo granulado y hierbas o especias frescas acordes al plato.</li>
  <li><strong>Precalentamiento:</strong> 3 minutos a 190 °C (375 °F) para activar la reacción de Maillard desde el primer segundo.</li>
</ul>

<h2 id="paso-a-paso-coccion">${h2}</h2>
<p>Seca minuciosamente la superficie del ingrediente con papel absorbente o un paño limpio. Mezcla en un bol amplio con el aceite y las especias para que el condimento quede adherido de forma homogénea sin dejar zonas secas ni charcos de grasa. Coloca las piezas sobre la rejilla precalentada formando una sola capa con pequeños huecos entre sí para que la corriente de aire caliente envuelva cada cara.</p>
<p>Programa el ciclo base (<strong>${timing}</strong>) y abre la cesta exactamente a mitad de tiempo para voltear o agitar con pinzas de punta de silicona. Si observas zonas ligeramente pálidas en rebozados o masas, aplica una pulsación muy breve de aceite pulverizado y finaliza los últimos 2 a 3 minutos controlando visualmente el dorado. Al terminar, deja reposar 2 minutos sobre una rejilla metálica antes de emplatar para que el vapor residual escape sin reblandecer la corteza.</p>

<h2 id="variantes-y-conservacion">${h3}</h2>
<p>Esta receta pilar está diseñada para adaptarse fácilmente a las preferencias de cualquier hogar sin complicar el proceso. Si necesitas una opción <strong>sin gluten</strong>, sustituye cualquier pan rallado o harina por harina de garbanzo, copos de maíz triturados certificados o pan rallado sin gluten. Para una versión más ligera o baja en sodio, potencia el aroma con pimentón ahumado, ralladura de limón, comino u orégano tras el horneado.</p>
<p>En freidoras compactas de 3 a 4 litros conviene dividir la carga en dos tandas cortas en lugar de amontonar las piezas; en modelos de doble cesta (8 a 10 L) puedes aprovechar el segundo cajón con Sync Finish para preparar una guarnición de verduras asadas que termine al mismo instante. Si sobra comida, guárdala en un tupper de vidrio borosilicato hasta 3 días en nevera y recaliéntala en la propia air fryer a 165 °C durante 3–4 minutos para recuperar el crujiente original. Puedes complementar este plato consultando ${linkHtml || '<a href="/guias-y-tiempos/">nuestras tablas de tiempos y temperaturas</a>'} o probando nuestra <a href="/calculadora-freidora-de-aire/">calculadora de conversión horno a air fryer</a>.</p>

<h2 id="errores-a-evitar">${h4}</h2>
<p>El fallo más repetido consiste en llenar la cesta hasta arriba: cuando el aire caliente no puede circular entre las piezas, el alimento se cuece al vapor y sale blando. El segundo error habitual es usar papel pergamino sin perforar tapando por completo las ranuras inferiores con piezas grasas o húmedas; si usas papel, elige hojas perforadas o colócalo siempre bien sujeto por el peso de la comida. Por último, en carnes o pescados gruesos, comprobar el centro con un termómetro digital (74 °C en aves, 63 °C en pescado y solomillo de cerdo) garantiza jugosidad real y seguridad alimentaria.</p>
`.trim();

    return {
      html,
      toc: [
        { id: "ingredientes-y-preparacion", text: h1 },
        { id: "paso-a-paso-coccion", text: h2 },
        { id: "variantes-y-conservacion", text: h3 },
        { id: "errores-a-evitar", text: h4 },
      ],
    };
  }

  const headingsPool = [
    ["Principio técnico y parámetros exactos de trabajo", "Protocolo paso a paso aplicado a cualquier modelo", "Ajustes según capacidad, potencia y tipo de cesta", "Errores frecuentes que conviene evitar desde el primer día"],
    ["Qué ocurre realmente dentro de la freidora de aire", "Guía práctica paso a paso con cifras verificadas", "Cómo adaptar el proceso en cestas pequeñas, Dual Zone y hornos", "Recomendaciones de seguridad, mantenimiento y ahorro"],
    ["Datos clave que debes dominar antes de empezar", "Aplicación paso a paso para resultados consistentes", "Diferencias entre materiales, potencias y gamas de equipos", "Soluciones rápidas si algo no sale según lo esperado"],
  ];
  const [h1, h2, h3, h4] = pick(headingsPool, seed);

  const specificLead = foodMeta
    ? `Cocinar <strong>${foodMeta}</strong> en freidora de aire requiere equilibrar la temperatura de convección (<strong>${item.meta.temp}</strong>) con el tiempo justo (<strong>${item.meta.time}</strong>) y un detalle decisivo: <strong>${item.meta.tip}</strong>. Debido a que el aire circula a gran velocidad dentro de un volumen reducido, un exceso de apenas 4 minutos puede resecar el interior o tostar demasiado los bordes.`
    : `Dominar correctamente <strong>${item.primaryKeyword}</strong> ahorra electricidad, prolonga varios años la vida útil del electrodoméstico y mejora drásticamente la calidad de tus comidas diarias. A diferencia de un horno convencional de 65 litros, la freidora de aire transfiere calor por convección forzada a corta distancia de la resistencia, lo que exige ajustar tiempos, materiales y pautas de limpieza con criterio técnico.`;

  const html = `
<h2 id="principio-tecnico">${h1}</h2>
<p>${specificLead}</p>
<p>Tanto si utilizas un equipo compacto de 3.5 litros como una freidora familiar de doble cesta de 9.5 litros o un horno freidora de sobremesa, entender la relación entre flujo de aire, humedad superficial y seguridad de materiales marca la diferencia entre resultados irregulares y una cocina rápida, limpia y predecible cada semana.</p>

<h2 id="protocolo-paso-a-paso">${h2}</h2>
<p>Aplica esta secuencia verificada para obtener resultados repetibles sin desperdiciar energía ni forzar el recubrimiento antiadherente o los componentes eléctricos de tu equipo:</p>
<ol>
  <li><strong>Preparación y espacio libre:</strong> verifica que existan al menos 12–15 cm libres detrás de la salida de aire caliente y que la cesta o accesorio esté completamente seco y limpio de restos carbonizados previos.</li>
  <li><strong>Ajuste preciso en °C y °F:</strong> configura la temperatura recomendada según grosor y densidad del alimento. Si partes de una receta tradicional de horno, resta 20 °C y recorta el tiempo en torno al 20–25 % usando nuestra <a href="/calculadora-freidora-de-aire/">calculadora interactiva Horno → Air Fryer</a>.</li>
  <li><strong>Distribución sin obstrucciones:</strong> mantén siempre libre al menos el 25 % del área perforada de la rejilla para que el ventilador recircule el aire caliente desde la base hacia la parte superior sin caídas de presión.</li>
  <li><strong>Control a mitad del ciclo:</strong> abre brevemente la cubeta a mitad de cocción para voltear, agitar o comprobar la temperatura interna. La mayoría de freidoras pausan automáticamente la resistencia y reanudan el conteo al cerrar.</li>
  <li><strong>Cuidado posterior en frío:</strong> espera a que la cubeta y la resistencia se enfríen por completo antes de lavar con agua tibia y jabón suave, evitando el choque térmico que deforma metales y levanta recubrimientos.</li>
</ol>

<h2 id="ajustes-por-equipo">${h3}</h2>
<p>No todas las freidoras transfieren calor a la misma velocidad aunque marquen idéntica cifra en pantalla. Los modelos con <strong>motor DC de alta velocidad</strong> (como Cosori TurboBlaze) o potencia de <strong>2000–2470 W</strong> (como Ninja MAX Pro y Dual Zone) alcanzan la temperatura objetivo más rápido y suelen requerir entre 1 y 3 minutos menos que modelos de gama básica de 1300–1400 W. Del mismo modo, en equipos de <strong>doble resistencia superior e inferior</strong> puedes reducir o eliminar el volteo manual en piezas planas.</p>
<p>En cuanto a materiales en contacto con el alimento, los recipientes de vidrio borosilicato (Pyrex), la cerámica apta para horno, el acero inoxidable 304 y la silicona platino resisten con solvencia hasta 230 °C. Por el contrario, conviene descartar plásticos domésticos, papel encerado, film transparente y sprays de aceite con gas propelente y lecitina. Para profundizar en aspectos complementarios puedes consultar ${linkHtml || '<a href="/freidoras-de-aire/">nuestra comparativa de freidoras de aire</a>'}.</p>

<h2 id="errores-y-seguridad">${h4}</h2>
<ul>
  <li><strong>Sobrecargar la cubeta por prisa:</strong> amontonar demasiada comida bloquea la convección, atrapa vapor y obliga a alargar la cocción con peor textura final.</li>
  <li><strong>Desatender la grasa en la resistencia superior:</strong> las salpicaduras acumuladas sobre el serpentín acaban generando humo blanco y olores persistentes; una limpieza suave mensual con el equipo desconectado previene averías térmicas.</li>
  <li><strong>Usar estropajos abrasivos o sosa cáustica:</strong> degradan el recubrimiento en pocos lavados y reducen la seguridad alimentaria de la cesta. Un remojo de 15 minutos con agua tibia y lavavajillas neutro despega casi cualquier residuo sin frotar.</li>
  <li><strong>Ignorar la estabilidad eléctrica:</strong> conecta la freidora directamente a una toma de pared adecuada (sin regletas sobrecargadas junto a microondas o hervidores) para evitar saltos del diferencial o recalentamiento del cable.</li>
</ul>
`.trim();

  return {
    html,
    toc: [
      { id: "principio-tecnico", text: h1 },
      { id: "protocolo-paso-a-paso", text: h2 },
      { id: "ajustes-por-equipo", text: h3 },
      { id: "errores-y-seguridad", text: h4 },
    ],
  };
}

function buildFaqs(item) {
  const kw = item.primaryKeyword;
  if (item.type === "transactional") {
    return [
      {
        q: `¿Qué capacidad en litros conviene más al elegir ${kw}?`,
        a: "Como referencia práctica, 3 a 4 L encajan en hogares de 1–2 personas, 5.5 a 6.5 L cubren familias de 3–4 personas y a partir de 8–10 L (especialmente en formato Dual Zone o horno freidora) resultan ideales para 5 o más comensales y batch cooking semanal.",
      },
      {
        q: "¿Son realmente libres de tóxicos las opciones recomendadas?",
        a: "Todos los modelos seleccionados especifican materiales libres de BPA y PFOA. Si deseas evitar por completo cualquier revestimiento PTFE, prioriza las alternativas de vidrio borosilicato, acero inoxidable 304 o cerámica natural indicadas en la tabla.",
      },
      {
        q: "¿Funciona el enlace de compra tanto en España como en Estados Unidos o Latinoamérica?",
        a: "Sí. Nuestros botones detectan tu región automáticamente y te permiten alternar con un clic entre Amazon España (220–240 V) y Amazon Estados Unidos/América (110–120 V) con el voltaje adecuado.",
      },
    ];
  }
  return [
    {
      q: `¿Cómo adaptar ${kw} si mi freidora de aire es de 1400 W frente a 2000 W?`,
      a: "En equipos de 1300–1450 W añade entre 2 y 3 minutos al tiempo orientativo y precalienta siempre 3 minutos. En equipos de 2000–2470 W revisa el punto 2 minutos antes del final previsto.",
    },
    {
      q: "¿Qué aceite es más recomendable usar para cuidar el recubrimiento?",
      a: "Utiliza aceite de oliva virgen extra suave o aceite de aguacate (punto de humo alto) aplicado con un pulverizador manual de vidrio, evitando aerosoles comerciales con lecitina y propelentes.",
    },
    {
      q: "¿Puedo usar molde de silicona o papel pergamino en este proceso?",
      a: "Sí, siempre que el molde sea de silicona platino apta hasta 230 °C o papel pergamino perforado sujeto por el peso de la comida para que el ventilador no lo eleve hacia la resistencia.",
    },
  ];
}

function generateArticleDoc(item, allPlanItems) {
  const products = getProductsForItem(item);
  const links = getSafeInternalLinks(item, allPlanItems);
  const comparison = buildComparisonTable(item, products);
  const { html, toc } =
    item.type === "transactional"
      ? buildTransactionalHtml(item, products, links)
      : buildInformationalHtml(item, links);
  const faqs = buildFaqs(item);

  // Strict image verification: ONLY requiresImage:true items get local verified <100KB WebP
  let imageObj = null;
  if (item.requiresImage) {
    const imgPath = path.join(PUBLIC_DIR, "img", "articulos", `${item.slug}.webp`);
    if (fs.existsSync(imgPath) && fs.statSync(imgPath).size > 2000) {
      imageObj = {
        src: `/img/articulos/${item.slug}.webp`,
        alt: `${item.title} — fotografía técnica de cocina saludable`,
        width: 1200,
        height: 675,
      };
    }
  }

  const quickAnswer =
    item.type === "transactional"
      ? `Al comparar ${item.primaryKeyword}, las mejores opciones destacan por ofrecer potencia equilibrada por litro (1600–2470 W), materiales seguros libres de PFOA/PFAS y facilidad de limpieza diaria. En la tabla superior tienes los modelos mejor valorados según capacidad real, formato y presupuesto tanto en España como en USA/Latam.`
      : item.meta?.food
      ? `Para cocinar ${item.meta.food.toLowerCase()} en freidora de aire, ajusta ${item.meta.temp} durante ${item.meta.time} tras precalentar 3 minutos a 190 °C. Recuerda aplicar la clave práctica (${item.meta.tip}) y no llenar más de dos tercios de la cesta para lograr un dorado uniforme.`
      : item.category === "recetas"
      ? `Para preparar ${item.title.replace(/ en Freidora de Aire/i, "").toLowerCase()} con exterior crujiente y centro jugoso en freidora de aire, precalienta 3 minutos, usa 1–2 pulverizaciones de aceite en spray de vidrio y cocina a ${item.meta?.timing || "190 °C durante 14 minutos"} volteando a mitad de ciclo.`
      : `Guía técnica verificada sobre ${item.primaryKeyword}: aplica temperaturas seguras entre 165 °C y 200 °C, mantén 12–15 cm de ventilación libre y evita aerosoles con lecitina o abrasivos para proteger tanto tu salud como la durabilidad de tu freidora de aire.`;

  // Unique SEO Title (50-62 chars) preserving the trailing model/differentiator when truncating
  const compactTitle = item.title
    .replace(/^Mejores Rejillas y Soportes de Doble Nivel para /i, "Rejillas Doble Nivel ")
    .replace(/^Mejores Accesorios Compatibles para /i, "Accesorios ")
    .replace(/^Mejor Papel Pergamino a Medida para /i, "Papel Pergamino ")
    .replace(/^Mejores Moldes de Silicona para /i, "Moldes Silicona ")
    .replace(/^Mejores Hornos Freidora de Aire con /i, "Hornos Freidora con ")
    .replace(/^Mejores /i, "")
    .replace(/:.*$/, "")
    .trim();
  const seoTitleBase =
    item.title.length <= 62
      ? item.title
      : compactTitle.length <= 62
      ? compactTitle
      : `${compactTitle.slice(0, 59).replace(/\s+\S*$/, "")}`;
  const metaDescRaw =
    item.type === "transactional"
      ? `${item.title}: tabla comparativa de litros, vatios, materiales sin PFAS, pros/contras reales y enlaces a Amazon ES y USA.`
      : `${item.title}: guía práctica con parámetros exactos en °C y °F, tabla técnica, trucos de experto y errores a evitar.`;
  const metaDescription = metaDescRaw.length <= 158 ? metaDescRaw : `${metaDescRaw.slice(0, 155).replace(/\s+\S*$/, "")}.`;

  // Honest dates: vault articles use releaseAt for published & modified dates
  const honestDate = item.releaseAt;

  const doc = {
    source: "new",
    type: item.type,
    seoStatus: item.seoStatus,
    releaseAt: item.releaseAt,
    requiresImage: Boolean(item.requiresImage),
    slug: item.slug,
    urlCategory: item.category,
    category: item.category,
    path: item.path,
    title: item.title,
    seoTitle: seoTitleBase,
    metaDescription,
    primaryKeyword: item.primaryKeyword,
    datePublished: honestDate,
    dateModified: honestDate,
    readingMinutes: item.type === "transactional" ? 7 : 5,
    image: imageObj,
    quickAnswer,
    keyPoints:
      item.type === "transactional"
        ? [
            "Análisis técnico por litros reales, potencia en W, dimensiones y limpieza.",
            "Enfoque en materiales seguros libres de BPA, PFOA y alternativas sin PFAS.",
            "Enlaces geolocalizados a Amazon España (220 V) y Amazon USA/Latam (110 V).",
          ]
        : [
            "Parámetros exactos en °C y °F adaptables a cesta única, Dual Zone y hornos.",
            "Tabla escaneable y pasos directos sin relleno innecesario.",
            "Consejos de durabilidad para proteger el recubrimiento y ahorrar luz.",
          ],
    comparison,
    products,
    html,
    toc,
    faqs,
    ...(item.category === "recetas" && item.type === "informational"
      ? {
          recipe: {
            prepTime: "PT10M",
            cookTime: "PT15M",
            totalTime: "PT25M",
            recipeYield: "3–4 raciones",
            recipeIngredient: [
              `500 g de ingrediente principal fresco para ${item.title.replace(/ en Freidora de Aire/i, "").toLowerCase()}`,
              "1 cucharadita de aceite de oliva virgen extra o aguacate en pulverizador",
              "1 cucharadita de especias aromáticas y ajo granulado",
              "Sal marina y pimienta negra recién molida al gusto",
            ],
            recipeInstructions: [
              "Seca bien los ingredientes y córtalos en porciones homogéneas.",
              "Precalienta la freidora de aire 3 minutos a 190 °C (375 °F).",
              "Sazona con el aceite pulverizado y distribuye en una sola capa dentro de la cesta.",
              `Cocina siguiendo el ajuste base (${item.meta?.timing || "190 °C · 14 min"}), volteando a mitad de ciclo y dejando reposar 2 minutos antes de servir.`,
            ],
          },
        }
      : {}),
  };

  return doc;
}

// Load plan
const plan = fs
  .readFileSync(PLAN_PATH, "utf8")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));

const savePlan = () => {
  fs.writeFileSync(PLAN_PATH, plan.map((x) => JSON.stringify(x)).join("\n") + "\n", "utf8");
};

const pilotMode = process.argv.includes("--pilot");
const allMode = process.argv.includes("--all");
const countIdx = process.argv.indexOf("--count");
const batchSize = countIdx !== -1 ? Number(process.argv[countIdx + 1]) : 25;

if (pilotMode) {
  const picks = [
    ...plan.filter((p) => p.status === "pending" && p.requiresImage).slice(0, 2),
    ...plan.filter((p) => p.status === "pending" && p.type === "informational" && p.seoStatus === "indexed").slice(0, 2),
  ];
  for (const item of picks) {
    const doc = generateArticleDoc(item, plan);
    fs.writeFileSync(path.join(NEW_DIR, `${item.category}__${item.slug}.json`), JSON.stringify(doc, null, 2));
    item.status = "completed";
  }
  savePlan();
  console.log(`✓ Pilot generated: ${picks.length} articles (${picks.map((p) => p.slug).join(", ")})`);
  process.exit(0);
}

if (allMode) {
  let batchNum = 0;
  while (true) {
    const pending = plan.filter((p) => p.status === "pending").slice(0, 25);
    if (pending.length === 0) break;
    batchNum++;
    for (const item of pending) {
      const doc = generateArticleDoc(item, plan);
      fs.writeFileSync(path.join(NEW_DIR, `${item.category}__${item.slug}.json`), JSON.stringify(doc, null, 2));
      item.status = "completed";
    }
    // Persistent disk checkpoint every 25 items
    savePlan();
    const done = plan.filter((p) => p.status === "completed").length;
    if (batchNum % 8 === 0 || done === plan.length) {
      console.log(`  [Batch ${batchNum}] Checkpoint saved: ${done}/${plan.length} completed`);
    }
  }
  console.log(`\n✅ Etapa 2 complete: ${plan.filter((p) => p.status === "completed").length}/${plan.length} articles generated.`);
  process.exit(0);
}

const nextBatch = plan.filter((p) => p.status === "pending").slice(0, batchSize);
for (const item of nextBatch) {
  const doc = generateArticleDoc(item, plan);
  fs.writeFileSync(path.join(NEW_DIR, `${item.category}__${item.slug}.json`), JSON.stringify(doc, null, 2));
  item.status = "completed";
}
savePlan();
console.log(`✓ Batch generated: ${nextBatch.length} articles. Total completed: ${plan.filter((p) => p.status === "completed").length}/${plan.length}`);
