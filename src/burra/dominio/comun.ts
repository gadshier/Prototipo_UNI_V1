import { MENSAJES } from "./constantes";
import type {
  EstadoBurra,
  Evento,
  Incidencia,
  Motivo,
  Resultado,
  Ruta,
} from "./tipos";

/** Rechazo de negocio con su mensaje por defecto. */
export function fallo<T = object>(motivo: Motivo): Resultado<T> {
  return { ok: false, motivo, mensaje: MENSAJES[motivo] };
}

/** Nombre de la ruta para mostrar (o su id si no se encuentra). */
export function nombreRutaDe(rutas: Ruta[], rutaId: string): string {
  return rutas.find((r) => r.id === rutaId)?.nombre ?? rutaId;
}

export function crearEvento(
  hora: number,
  actor: string,
  accion: string,
  detalle: string,
): Evento {
  return { hora, actor, accion, detalle };
}

const NOMBRE_TIPO: Record<Incidencia["tipo"], string> = {
  AVERIA: "Avería",
  RETRASO: "Retraso",
  DESVIO: "Desvío",
  CANCELACION: "Cancelación",
};

/** Rótulo legible de una incidencia: «Avería de la Unidad 03», «Desvío de la ruta Carabayllo». */
export function rotuloIncidencia(
  inc: Incidencia,
  estado: EstadoBurra,
  rutas: Ruta[],
): string {
  const tipo = NOMBRE_TIPO[inc.tipo];
  const bus = inc.busId
    ? estado.buses.find((b) => b.id === inc.busId)
    : undefined;
  if (bus) return `${tipo} de la Unidad ${bus.numeroUnidad}`;
  return `${tipo} de la ruta ${nombreRutaDe(rutas, inc.rutaId)}`;
}
