// Selectores de lectura para la UI. Envuelven las consultas puras del dominio.
//
// Importante: los que devuelven objetos o listas se memorizan por estado + argumentos.
// Con el mismo estado devuelven la MISMA referencia; si no, `useComedor(...)`
// (Zustand v5 / useSyncExternalStore) entraría en un ciclo de renders.
import * as reglas from "@/comedor/dominio";
import type { Contadores, EntradaEspera, Entrega, EstadoComedor, Evento, Reserva, Turno } from "@/comedor/dominio";

type Argumento = string | number;

/** Memoriza `calcular` por identidad del estado y por los argumentos. */
export function memorizar<A extends Argumento[], R>(calcular: (e: EstadoComedor, ...args: A) => R) {
  const cache = new WeakMap<EstadoComedor, Map<string, R>>();
  return (e: EstadoComedor, ...args: A): R => {
    let porArgumentos = cache.get(e);
    if (!porArgumentos) {
      porArgumentos = new Map();
      cache.set(e, porArgumentos);
    }
    const clave = args.join("|");
    if (!porArgumentos.has(clave)) porArgumentos.set(clave, calcular(e, ...args));
    return porArgumentos.get(clave) as R;
  };
}

/** Firmas públicas del Comedor. */
export type SelectoresComedor = {
  contadores(e: EstadoComedor, servicioId: string): Contadores;
  estadoMostrado(e: EstadoComedor, servicioId: string): "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO";
  nivelDisponibilidad(e: EstadoComedor, servicioId: string): "HAY" | "POCAS" | "AGOTADO";
  ocupacionTurnos(e: EstadoComedor, servicioId: string): { turno: Turno; ocupacion: number; libres: number; lleno: boolean }[];
  reservaDe(e: EstadoComedor, servicioId: string, beneficiario: string): Reserva | undefined;
  tieneRacion(e: EstadoComedor, servicioId: string, beneficiario: string): boolean;
  tieneIntencion(e: EstadoComedor, servicioId: string, beneficiario: string): boolean;
  posicionEnEspera(e: EstadoComedor, servicioId: string, beneficiario: string): number | null;
  listaEspera(e: EstadoComedor, servicioId: string): (EntradaEspera & { nombre: string })[];
  ultimasEntregas(e: EstadoComedor, servicioId: string, n: number): (Entrega & { nombre: string })[];
  serieHoraria(e: EstadoComedor, servicioId: string): { intervalo: string; reservas: number; entregas: number }[];
  bitacora(e: EstadoComedor, n: number): Evento[];
  reservasConfirmadas(e: EstadoComedor, servicioId: string): (Reserva & { nombre: string })[];
  lineaDeTiempo(e: EstadoComedor, reservaCodigo: string): Evento[];
  /** Añadido en A1-C4 (no cambia las firmas anteriores): el aviso solo si sigue vigente. */
  avisoLiberadasVigente(e: EstadoComedor): EstadoComedor["avisoLiberadas"];
};

export const selectores: SelectoresComedor = {
  contadores: memorizar(reglas.contadores),
  estadoMostrado: reglas.estadoMostrado,
  nivelDisponibilidad: reglas.nivelDisponibilidad,
  ocupacionTurnos: memorizar(reglas.ocupacionTurnos),
  /** La más reciente de la persona en el servicio. */
  reservaDe: reglas.reservaDe,
  tieneRacion: reglas.tieneRacion,
  tieneIntencion: reglas.tieneIntencion,
  posicionEnEspera: reglas.posicionEnEspera,
  listaEspera: memorizar(reglas.listaEspera),
  /** Más recientes primero. */
  ultimasEntregas: memorizar(reglas.ultimasEntregas),
  /** Tramos de 30 minutos. */
  serieHoraria: memorizar(reglas.serieHoraria),
  /** Más recientes primero. */
  bitacora: memorizar(reglas.bitacora),
  reservasConfirmadas: memorizar(reglas.reservasConfirmadas),
  /** P1: reservada → vencida → liberada → reasignada → entregada. */
  lineaDeTiempo: memorizar(reglas.lineaDeTiempo),
  avisoLiberadasVigente: reglas.avisoLiberadasVigente,
};
