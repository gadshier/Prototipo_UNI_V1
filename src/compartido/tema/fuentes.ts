import localFont from "next/font/local";

// Fuentes alojadas en el propio proyecto: funcionan sin internet tras compilar.
// Licencia SIL OFL 1.1 (ver LICENCIA-*.txt en esta carpeta). Obtenidas de
// Fontsource (subconjunto latino, incluye tildes, ñ, ¿ y ¡).
//
// Sin `<link rel="preload">` (`preload: false`): al recargar en la misma pestaña
// (F5, `?reiniciar=1`) Chromium usa la fuente que ya tiene en memoria y avisa en
// la consola «preloaded … but not used» (PLAN_DEMO_SIN_FALLOS §1.5: cero avisos).
// `display: "fallback"`: hasta 100 ms sin pintar el texto mientras llega la
// fuente (en local llega antes, así que no hay cambio visible); si tardara más,
// se usa la de respaldo ajustada en métricas y solo se cambia si llega en 3 s,
// nunca un salto tardío a mitad de la presentación.

/** Texto e interfaz: Source Sans 3 (la del SGD de la UNI), variable 200–900. */
export const fuenteTexto = localFont({
  src: "./fuentes/source-sans-3-latin-wght-normal.woff2",
  variable: "--fuente-texto",
  weight: "200 900",
  display: "fallback",
  preload: false,
});

/** Títulos cortos, marca y cifras clave: Barlow Semi Condensed (la del portal UNI). */
export const fuenteTitulo = localFont({
  src: [
    { path: "./fuentes/barlow-semi-condensed-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fuentes/barlow-semi-condensed-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fuente-titulo",
  display: "fallback",
  preload: false,
});
