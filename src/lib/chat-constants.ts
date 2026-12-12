export const CHAT_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/friturasaludable-chat";

export const CHAT_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVod2p2dWhiaW1xYWt2enFidnZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg1MTk0MDEsImV4cCI6MjA4NDA5NTQwMX0.bU9VYNS6MGE-Dx4OrD45t6jb4AAtv3da_DLPFXNLnb4";

export const CHAT_DEFAULT_WELCOME =
  "¡Hola! Soy el Asesor de Freidoras de Aire y Cocina Saludable IA de FrituraSaludable.com. Pregúntame qué freidora elegir por litros o marca, tiempos y temperaturas exactas en °C/°F, accesorios sin tóxicos o cómo limpiar tu equipo.";

export const CHAT_STARTER_OPTIONS = [
  "¿Cuántos litros necesito para 4 personas?",
  "Cosori vs Ninja: ¿cuál conviene más?",
  "Tiempo y °C para pechuga de pollo jugosa",
  "Mejores freidoras sin teflón ni PFAS",
];
