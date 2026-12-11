// Reglas de la terminal de puerta: validación de reservas y atención convencional.
import { leerCodigo } from "./codigos";
import {
  buscarBeneficiario,
  buscarReserva,
  buscarServicio,
  disponibles,
  entregaDe,
  reservaConfirmadaDe,
} from "./consultas";
import { MENSAJE_TIENE_RESERVA, MENSAJES } from "./mensajes";
import { cerrarReserva, sinEsperaDe } from "./reservas";
import { confirmar, conEvento, rechazar } from "./salida";
import type { Beneficiario, Entrega, EstadoComedor, Modalidad, Motivo, Reserva, Salida, Turno } from "./tipos";

type DatosEntregaValida = { reserva: Reserva; beneficiario: Beneficiario; turno: Turno };

/** `id` de la entrega nueva. Las entregas nunca se borran, así que la longitud sirve de correlativo. */
const idEntrega = (e: EstadoComedor) => `E-${String(e.entregas.length + 1).padStart(6, "0")}`;

/** Lo leído, acortado para la bitácora (un texto pegado por error puede ser enorme). */
const resumirLeido = (texto: string) => (!texto ? "(vacío)" : texto.length > 24 ? `${texto.slice(0, 24)}…` : texto);

/**
 * Rechazo de la puerta: a diferencia del rechazo genérico, deja el evento
 * VALIDACION_RECHAZADA (para ver el intento duplicado) sin tocar contadores ni reloj.
 */
function rechazarEnPuerta(
  e: EstadoComedor,
  motivo: Motivo,
  texto: string,
  servicioId: string,
  actor: string,
  reservaCodigo?: string,
): Salida<never> {
  const estado = conEvento(
    e,
    { tipo: "VALIDACION_RECHAZADA", detalle: `${resumirLeido(texto)}: ${MENSAJES[motivo]}`, servicioId, reservaCodigo },
    actor,
  );
  return { estado, resultado: { ok: false, motivo, mensaje: MENSAJES[motivo] } };
}

/** Busca la reserva que corresponde a lo leído, o el motivo de rechazo (precedencia de §4.1). */
function reservaParaEntregar(
  e: EstadoComedor,
  texto: string,
  servicioId: string,
): { reserva: Reserva } | { motivo: Motivo; reservaCodigo?: string } {
  const leido = leerCodigo(texto);
  if (!leido) return { motivo: "CODIGO_NO_VALIDO" };

  if (leido.tipo === "RESERVA") {
    const reserva = buscarReserva(e, leido.valor);
    if (!reserva) return { motivo: "CODIGO_NO_VALIDO" };
    if (reserva.estado === "ENTREGADA") return { motivo: "YA_ENTREGADA", reservaCodigo: reserva.codigo };
    if (reserva.estado !== "CONFIRMADA" || reserva.servicioId !== servicioId) {
      return { motivo: "RESERVA_NO_VIGENTE", reservaCodigo: reserva.codigo };
    }
    return { reserva };
  }

  if (!buscarBeneficiario(e, leido.valor)) return { motivo: "CODIGO_NO_VALIDO" };
  if (entregaDe(e, servicioId, leido.valor)) return { motivo: "YA_ENTREGADA" };
  const reserva = reservaConfirmadaDe(e, servicioId, leido.valor);
  return reserva ? { reserva } : { motivo: "SIN_RESERVA" };
}

export function validarEntrega(
  e: EstadoComedor,
  d: { texto: string; servicioId: string },
  actor = "Sistema",
): Salida<DatosEntregaValida> {
  const texto = d.texto.trim().toUpperCase();
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio) return rechazarEnPuerta(e, "NO_EXISTE", texto, d.servicioId, actor);
  if (servicio.estado === "PLANIFICADO") return rechazarEnPuerta(e, "SERVICIO_NO_ABIERTO", texto, d.servicioId, actor);

  const hallazgo = reservaParaEntregar(e, texto, d.servicioId);
  if ("motivo" in hallazgo) {
    return rechazarEnPuerta(e, hallazgo.motivo, texto, d.servicioId, actor, hallazgo.reservaCodigo);
  }

  const { reservas, reserva } = cerrarReserva(e, hallazgo.reserva.codigo, "ENTREGADA");
  const beneficiario = buscarBeneficiario(e, reserva.beneficiario) as Beneficiario;
  const turno = servicio.turnos.find((t) => t.id === reserva.turnoId) as Turno;
  const entrega: Entrega = {
    id: idEntrega(e),
    servicioId: d.servicioId,
    beneficiario: reserva.beneficiario,
    canal: "DIGITAL",
    modalidad: reserva.modalidad,
    hora: e.reloj,
    reservaCodigo: reserva.codigo,
  };
  return confirmar(
    e,
    { reservas, entregas: [...e.entregas, entrega] },
    {
      tipo: "ENTREGA_DIGITAL",
      detalle: `Entregada a ${beneficiario.nombre} (${reserva.codigo})`,
      servicioId: d.servicioId,
      reservaCodigo: reserva.codigo,
    },
    actor,
    { reserva, beneficiario, turno },
  );
}

/** Entrega en la puerta a quien no reservó. Sin carnet queda «sin identificar». */
export function atencionConvencional(
  e: EstadoComedor,
  d: { servicioId: string; modalidad: Modalidad; carnet?: string },
  actor = "Sistema",
): Salida<{ entrega: Entrega }> {
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio) return rechazar(e, "NO_EXISTE");
  if (servicio.estado === "PLANIFICADO") return rechazar(e, "SERVICIO_NO_ABIERTO");

  const carnet = d.carnet?.trim().toUpperCase() || undefined;
  if (carnet !== undefined) {
    if (leerCodigo(carnet)?.tipo !== "CARNET" || !buscarBeneficiario(e, carnet)) return rechazar(e, "CODIGO_NO_VALIDO");
    if (entregaDe(e, d.servicioId, carnet)) return rechazar(e, "YA_ENTREGADA");
    if (reservaConfirmadaDe(e, d.servicioId, carnet)) return rechazar(e, "YA_TIENE_RACION", MENSAJE_TIENE_RESERVA);
  }
  if (disponibles(e, d.servicioId) <= 0) return rechazar(e, "SIN_CUPO");

  const entrega: Entrega = {
    id: idEntrega(e),
    servicioId: d.servicioId,
    canal: "CONVENCIONAL",
    modalidad: d.modalidad,
    hora: e.reloj,
    ...(carnet ? { beneficiario: carnet } : {}),
  };
  const quien = carnet ? (buscarBeneficiario(e, carnet) as Beneficiario).nombre : "persona sin identificar";
  return confirmar(
    e,
    // Quien recibe su ración deja de esperar en ese servicio.
    { entregas: [...e.entregas, entrega], ...(carnet ? { espera: sinEsperaDe(e, d.servicioId, carnet) } : {}) },
    { tipo: "ENTREGA_CONVENCIONAL", detalle: `Atención convencional a ${quien}`, servicioId: d.servicioId },
    actor,
    { entrega },
  );
}
