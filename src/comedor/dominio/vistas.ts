// Listas ya preparadas para las pantallas (todas derivadas, nada se guarda).
import { formatearHora, numeroDeReserva } from "./codigos";
import { buscarReserva, nombreDe } from "./consultas";
import type { EntradaEspera, Entrega, EstadoComedor, Evento, Reserva } from "./tipos";

const TRAMO = 30;

/** Lista de espera del servicio por orden de llegada, con el nombre de cada persona. */
export function listaEspera(e: EstadoComedor, servicioId: string): (EntradaEspera & { nombre: string })[] {
  return e.espera
    .filter((x) => x.servicioId === servicioId)
    .sort((a, b) => a.orden - b.orden)
    .map((x) => ({ ...x, nombre: nombreDe(e, x.beneficiario) }));
}

/** Las `n` entregas más recientes del servicio (la primera es la última). */
export function ultimasEntregas(e: EstadoComedor, servicioId: string, n: number): (Entrega & { nombre: string })[] {
  if (n <= 0) return []; // `slice(-0)` devolvería todo
  return e.entregas
    .filter((x) => x.servicioId === servicioId)
    .slice(-n)
    .reverse()
    .map((x) => ({ ...x, nombre: nombreDe(e, x.beneficiario) }));
}

/** Reservas creadas y entregas por tramos de 30 minutos, del primer al último tramo con datos. */
export function serieHoraria(
  e: EstadoComedor,
  servicioId: string,
): { intervalo: string; reservas: number; entregas: number }[] {
  const tramo = (minuto: number) => Math.floor(minuto / TRAMO) * TRAMO;
  const reservas = e.reservas.filter((r) => r.servicioId === servicioId).map((r) => tramo(r.creadaEn));
  const entregas = e.entregas.filter((x) => x.servicioId === servicioId).map((x) => tramo(x.hora));
  const todos = [...reservas, ...entregas];
  if (todos.length === 0) return [];
  const desde = Math.min(...todos);
  const hasta = Math.max(...todos);
  const serie = [];
  for (let inicio = desde; inicio <= hasta; inicio += TRAMO) {
    serie.push({
      intervalo: formatearHora(inicio),
      reservas: reservas.filter((t) => t === inicio).length,
      entregas: entregas.filter((t) => t === inicio).length,
    });
  }
  return serie;
}

/** Los `n` eventos más recientes, primero el último. */
export const bitacora = (e: EstadoComedor, n: number): Evento[] => (n <= 0 ? [] : e.eventos.slice(-n).reverse());

/** Reservas CONFIRMADA del servicio por código, con el nombre de cada persona. */
export function reservasConfirmadas(e: EstadoComedor, servicioId: string): (Reserva & { nombre: string })[] {
  // Índice de nombres: con el servicio al máximo hay miles de filas y buscar uno por uno es cuadrático.
  // Se queda con el primero de cada código, igual que `nombreDe`; lo que no está se resuelve con él.
  const nombres = new Map<string, string>();
  for (const b of e.beneficiarios) if (!nombres.has(b.codigo)) nombres.set(b.codigo, b.nombre);
  return e.reservas
    .filter((r) => r.servicioId === servicioId && r.estado === "CONFIRMADA")
    .sort((a, b) => numeroDeReserva(a.codigo) - numeroDeReserva(b.codigo))
    .map((r) => ({ ...r, nombre: nombres.get(r.beneficiario) || nombreDe(e, r.beneficiario) }));
}

/**
 * Historia de una ración (P1): reservada → vencida → liberada → reasignada → entregada.
 * Reúne los eventos de la reserva pedida, de la reserva vencida de la que viene
 * (`reasignadaDe`) y de las reservas que la reemplazaron. En orden cronológico.
 */
export function lineaDeTiempo(e: EstadoComedor, reservaCodigo: string): Evento[] {
  const codigos = new Set([reservaCodigo]);
  const origen = buscarReserva(e, reservaCodigo)?.reasignadaDe;
  if (origen) codigos.add(origen);
  for (const r of e.reservas) if (r.reasignadaDe && codigos.has(r.reasignadaDe)) codigos.add(r.codigo);
  return e.eventos.filter((ev) => ev.reservaCodigo !== undefined && codigos.has(ev.reservaCodigo));
}
