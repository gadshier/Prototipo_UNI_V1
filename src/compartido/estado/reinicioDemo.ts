import { borrarDemosGuardadas, detenerEscrituras, permitirEscrituras } from "./almacenamientoSeguro";

/** Parámetro de la dirección que pide un reinicio de emergencia: `?reiniciar=1`. */
export const PARAMETRO_REINICIO = "reiniciar";

const VALORES_SI = new Set(["1", "true", "si", "sí", ""]);

/**
 * Si la dirección pide reiniciar (`?reiniciar=1`), devuelve la misma dirección
 * (ruta, otros parámetros y ancla) sin ese parámetro. Si no, `null`.
 */
export function urlSinReiniciar(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href, "http://localhost");
  } catch {
    return null;
  }
  const valor = url.searchParams.get(PARAMETRO_REINICIO);
  if (valor === null || !VALORES_SI.has(valor.trim().toLowerCase())) return null;
  url.searchParams.delete(PARAMETRO_REINICIO);
  // `//ruta/` se leería como otro servidor (`//ruta` = dirección sin protocolo).
  const ruta = url.pathname.replace(/^\/+/, "/");
  return `${ruta}${url.search}${url.hash}`;
}

function recargarCompleta(destino: string) {
  window.location.replace(destino);
}

/**
 * Reinicio total de las demos: borra lo guardado (`uni-*`), impide que algo lo
 * vuelva a escribir y recarga la página en `destino`. Al recargar, cada almacén
 * se crea de nuevo desde su semilla. Se usa en la pantalla de recuperación y en
 * `?reiniciar=1`; no lanza nunca.
 */
export function reiniciarYRecargar(destino: string = "/", navegar: (destino: string) => void = recargarCompleta): void {
  detenerEscrituras();
  borrarDemosGuardadas();
  try {
    navegar(destino);
  } catch {
    // Sin navegación (p. ej. en pruebas): lo guardado ya quedó borrado y se
    // vuelve a permitir guardar, para no dejar la página sin escrituras.
    permitirEscrituras();
  }
}
