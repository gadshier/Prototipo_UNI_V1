// Añadido A2. «No recogidos»: quien reservó, no recogió y no canceló (reservas VENCIDA).
// Cada fila empieza «Por revisar» y pasa a «Justificación aceptada» o «Falta registrada» (decisión final).
// No cambia reservas ni contadores: el Centro de control sigue igual.
import { formatearHora, numeroDeReserva } from "./codigos";
import { buscarServicio, buscarTurno, nombreDe } from "./consultas";
import type { DecisionNoRecogido, EstadoComedor, EstadoNoRecogido, Motivo, Resultado, TipoServicio } from "./tipos";

/** Datos de seguimiento de muestra de una reserva no recogida (los da la semilla). */
export type InfoNoRecogido = { justificacion?: string; vez: number };

export type FilaNoRecogido = {
  codigo: string;
  carnet: string;
  nombre: string;
  servicioId: string;
  tipo: TipoServicio;
  turno: string;
  /** `null` = «Sin justificar». */
  justificacion: string | null;
  /** Cuántas veces en el mes (esta incluida). */
  vez: number;
  estado: EstadoNoRecogido;
};

export const MENSAJE_YA_DECIDIDO = "Este no recogido ya tiene una decisión";
export const MENSAJE_SIN_JUSTIFICACION = "No hay justificación que aceptar: solo se puede registrar la falta";

/** Decisiones guardadas (tolerante: si lo guardado no es un objeto, no hay decisiones). */
export function decisionesGuardadas(e: EstadoComedor): Record<string, DecisionNoRecogido> {
  const d = e.decisionesNoRecogidos;
  return typeof d === "object" && d !== null && !Array.isArray(d) ? d : {};
}

/** Filas de no recogidos: todas las reservas VENCIDA, las más recientes primero. */
export function filasNoRecogidos(e: EstadoComedor, info: Readonly<Record<string, InfoNoRecogido>>): FilaNoRecogido[] {
  const decisiones = decisionesGuardadas(e);
  return e.reservas
    .filter((r) => r.estado === "VENCIDA")
    .sort((a, b) => (b.cerradaEn ?? 0) - (a.cerradaEn ?? 0) || numeroDeReserva(a.codigo) - numeroDeReserva(b.codigo))
    .map((r) => {
      const servicio = buscarServicio(e, r.servicioId);
      const turno = buscarTurno(e, r.turnoId)?.turno;
      const datos = info[r.codigo];
      return {
        codigo: r.codigo,
        carnet: r.beneficiario,
        nombre: nombreDe(e, r.beneficiario),
        servicioId: r.servicioId,
        tipo: servicio?.tipo ?? "ALMUERZO",
        turno: turno ? `${formatearHora(turno.inicio)}–${formatearHora(turno.fin)}` : "—",
        justificacion: datos?.justificacion?.trim() || null,
        vez: Math.max(1, datos?.vez ?? 1),
        estado: decisiones[r.codigo] ?? "POR_REVISAR",
      };
    });
}

/** Motivo por el que una decisión no se puede tomar sobre la fila, o `null` si se puede. */
export function motivoDecision(
  fila: Pick<FilaNoRecogido, "estado" | "justificacion">,
  decision: DecisionNoRecogido,
): { motivo: Motivo; mensaje: string } | null {
  if (fila.estado !== "POR_REVISAR") return { motivo: "TRANSICION_NO_PERMITIDA", mensaje: MENSAJE_YA_DECIDIDO };
  if (decision === "JUSTIFICACION_ACEPTADA" && !fila.justificacion) {
    return { motivo: "TRANSICION_NO_PERMITIDA", mensaje: MENSAJE_SIN_JUSTIFICACION };
  }
  return null;
}

export type SalidaNoRecogido = { estado: EstadoComedor; resultado: Resultado<{ estadoFila: EstadoNoRecogido }> };

/** «Aceptar justificación» o «Registrar falta» sobre un no recogido. */
export function decidirNoRecogido(
  e: EstadoComedor,
  datos: { codigo: string; decision: DecisionNoRecogido; info: Readonly<Record<string, InfoNoRecogido>> },
): SalidaNoRecogido {
  const fila = filasNoRecogidos(e, datos.info).find((f) => f.codigo === datos.codigo);
  if (!fila) return { estado: e, resultado: { ok: false, motivo: "NO_EXISTE", mensaje: "No encontramos esa reserva no recogida" } };
  const rechazo = motivoDecision(fila, datos.decision);
  if (rechazo) return { estado: e, resultado: { ok: false, ...rechazo } };
  return {
    estado: { ...e, decisionesNoRecogidos: { ...decisionesGuardadas(e), [datos.codigo]: datos.decision } },
    resultado: { ok: true, estadoFila: datos.decision },
  };
}

/** «1.ª vez este mes», «2.ª vez este mes»… */
export function textoReincidencia(vez: number): string {
  return `${vez}.ª vez este mes`;
}
