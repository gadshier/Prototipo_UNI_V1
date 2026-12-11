import type { Bus, Paradero, Ruta, Sentido } from "./tipos";

const RADIO_TIERRA_M = 6_371_000;

function aRadianes(grados: number): number {
  return (grados * Math.PI) / 180;
}

/** Distancia aproximada en metros entre dos coordenadas `[lat, lon]`. */
export function distanciaHaversine(
  a: [number, number],
  b: [number, number],
): number {
  const dLat = aRadianes(b[0] - a[0]);
  const dLon = aRadianes(b[1] - a[1]);
  const senLat = Math.sin(dLat / 2);
  const senLon = Math.sin(dLon / 2);
  const h =
    senLat * senLat +
    Math.cos(aRadianes(a[0])) * Math.cos(aRadianes(b[0])) * senLon * senLon;
  return 2 * RADIO_TIERRA_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Calcula los metros acumulados por cada vértice del trazado. */
export function calcularAcumulado(trazado: [number, number][]): number[] {
  if (trazado.length === 0) return [];
  const acumulado: number[] = [0];
  for (let i = 1; i < trazado.length; i++) {
    const tramo = distanciaHaversine(trazado[i - 1], trazado[i]);
    acumulado.push(acumulado[i - 1] + tramo);
  }
  return acumulado;
}

/** Interpola la coordenada `[lat, lon]` sobre el trazado a `m` metros desde el inicio. */
export function posicionEnTrazado(
  ruta: Ruta,
  m: number,
): [number, number] {
  const { trazado, acumulado } = ruta;
  if (trazado.length === 0) return [0, 0];
  if (trazado.length === 1 || m <= 0) return trazado[0];

  const totalAcumulado = acumulado[acumulado.length - 1];
  if (m >= totalAcumulado) return trazado[trazado.length - 1];

  for (let i = 0; i < acumulado.length - 1; i++) {
    const inicio = acumulado[i];
    const fin = acumulado[i + 1];
    if (m <= fin) {
      const segmento = fin - inicio;
      const fraccion = segmento === 0 ? 0 : (m - inicio) / segmento;
      const p0 = trazado[i];
      const p1 = trazado[i + 1];
      return [
        p0[0] + fraccion * (p1[0] - p0[0]),
        p0[1] + fraccion * (p1[1] - p0[1]),
      ];
    }
  }

  return trazado[trazado.length - 1];
}

/** Posición actual de un bus considerando su sentido de marcha. */
export function posicionBusEnMapa(
  ruta: Ruta,
  bus: Bus,
): [number, number] {
  const distancia =
    bus.sentido === "HACIA_UNI" ? bus.avance : ruta.longitud - bus.avance;
  return posicionEnTrazado(ruta, distancia);
}

/** Distancia del paradero desde el origen del sentido indicado. */
export function distanciaParaderoEnSentido(
  ruta: Ruta,
  paradero: Paradero,
  sentido: Sentido,
): number {
  if (sentido === "HACIA_UNI") return paradero.distanciaEnRuta;
  return Math.max(0, ruta.longitud - paradero.distanciaEnRuta);
}
