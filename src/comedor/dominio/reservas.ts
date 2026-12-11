// Reglas del estudiante: reservar, cancelar, intención y lista de espera.
// Los rechazos se comprueban en el orden de la especificación; gana el primero que aplica.
import { codigoReserva } from "./codigos";
import {
  buscarBeneficiario,
  buscarReserva,
  buscarServicio,
  disponibles,
  esperandoEn,
  ocupacion,
  posicionEnEspera,
  tieneIntencion,
  tieneRacion,
} from "./consultas";
import { confirmar, rechazar } from "./salida";
import type { EstadoComedor, Modalidad, Motivo, Reserva, Salida } from "./tipos";

export type DatosReserva = { servicioId: string; beneficiario: string; modalidad: Modalidad; turnoId: string };

/** Comprueba si se puede reservar. Devuelve el primer motivo de rechazo, o `null`. */
export function motivoParaNoReservar(e: EstadoComedor, d: DatosReserva): Motivo | null {
  const servicio = buscarServicio(e, d.servicioId);
  const turno = servicio?.turnos.find((t) => t.id === d.turnoId);
  if (!servicio || !turno || !buscarBeneficiario(e, d.beneficiario)) return "NO_EXISTE";
  if (servicio.estado !== "ABIERTO") return "SERVICIO_NO_ABIERTO";
  if (tieneRacion(e, d.servicioId, d.beneficiario)) return "YA_TIENE_RACION";
  if (disponibles(e, d.servicioId) <= 0) return "SIN_CUPO";
  if (ocupacion(e, d.turnoId) >= turno.capacidad) return "TURNO_LLENO";
  return null;
}

/**
 * Lista de espera sin las entradas pendientes de la persona en el servicio.
 * Se usa cuando recibe una ración (reserva o atención convencional): ya no espera.
 */
export function sinEsperaDe(e: EstadoComedor, servicioId: string, beneficiario: string): EstadoComedor["espera"] {
  return e.espera.filter((x) => !(x.servicioId === servicioId && x.beneficiario === beneficiario && x.estado !== "ACEPTADA"));
}

/**
 * Crea la reserva CONFIRMADA sin comprobar nada, sin evento y sin mover el reloj.
 * La usan `reservar` y las simulaciones (que dejan un único evento resumen).
 * Si la persona esperaba en la lista de ese servicio, sale de ella.
 */
export function aplicarReserva(e: EstadoComedor, d: DatosReserva): { estado: EstadoComedor; reserva: Reserva } {
  const reserva: Reserva = {
    codigo: codigoReserva(e.siguienteReserva),
    beneficiario: d.beneficiario,
    servicioId: d.servicioId,
    modalidad: d.modalidad,
    turnoId: d.turnoId,
    estado: "CONFIRMADA",
    creadaEn: e.reloj,
  };
  return {
    estado: {
      ...e,
      reservas: [...e.reservas, reserva],
      espera: sinEsperaDe(e, d.servicioId, d.beneficiario),
      siguienteReserva: e.siguienteReserva + 1,
    },
    reserva,
  };
}

export function reservar(e: EstadoComedor, d: DatosReserva, actor = "Sistema"): Salida<{ reserva: Reserva }> {
  const motivo = motivoParaNoReservar(e, d);
  if (motivo) return rechazar(e, motivo);
  const { estado, reserva } = aplicarReserva(e, d);
  return confirmar(
    estado,
    {},
    {
      tipo: "RESERVA_CREADA",
      detalle: `Reserva ${reserva.codigo} (${d.modalidad === "LLEVAR" ? "para llevar" : "comedor"})`,
      servicioId: d.servicioId,
      reservaCodigo: reserva.codigo,
    },
    actor,
    { reserva },
  );
}

/** Cambia el estado de una reserva y devuelve la lista nueva y la reserva actualizada. */
export function cerrarReserva(e: EstadoComedor, codigo: string, estado: Reserva["estado"]) {
  let actualizada: Reserva | undefined;
  const reservas = e.reservas.map((r) => {
    if (r.codigo !== codigo) return r;
    actualizada = { ...r, estado, cerradaEn: e.reloj };
    return actualizada;
  });
  return { reservas, reserva: actualizada as Reserva };
}

export function cancelarReserva(e: EstadoComedor, d: { codigo: string }, actor = "Sistema"): Salida {
  // Se lee igual que en la puerta: recortado y en mayúsculas.
  const codigo = d.codigo.trim().toUpperCase();
  const reserva = buscarReserva(e, codigo);
  if (!reserva) return rechazar(e, "NO_EXISTE");
  if (buscarServicio(e, reserva.servicioId)?.estado === "PLANIFICADO") return rechazar(e, "SERVICIO_NO_ABIERTO");
  if (reserva.estado === "ENTREGADA") return rechazar(e, "YA_ENTREGADA");
  if (reserva.estado !== "CONFIRMADA") return rechazar(e, "RESERVA_NO_VIGENTE");
  const { reservas } = cerrarReserva(e, codigo, "CANCELADA");
  return confirmar(
    e,
    { reservas },
    { tipo: "RESERVA_CANCELADA", detalle: `Reserva ${codigo} cancelada`, servicioId: reserva.servicioId, reservaCodigo: codigo },
    actor,
    {},
  );
}

type DatosPersona = { servicioId: string; beneficiario: string };

/** Marca la intención de asistir; si ya existía, la quita. No retiene ración. */
export function registrarIntencion(e: EstadoComedor, d: DatosPersona, actor = "Sistema"): Salida {
  if (!buscarServicio(e, d.servicioId) || !buscarBeneficiario(e, d.beneficiario)) return rechazar(e, "NO_EXISTE");
  const yaEstaba = tieneIntencion(e, d.servicioId, d.beneficiario);
  const intenciones = yaEstaba
    ? e.intenciones.filter((i) => !(i.servicioId === d.servicioId && i.beneficiario === d.beneficiario))
    : [...e.intenciones, { servicioId: d.servicioId, beneficiario: d.beneficiario }];
  return confirmar(
    e,
    { intenciones },
    {
      tipo: yaEstaba ? "INTENCION_RETIRADA" : "INTENCION_MARCADA",
      detalle: yaEstaba ? "Retiró su intención de asistir" : "Marcó intención de asistir (no separa ración)",
      servicioId: d.servicioId,
    },
    actor,
    {},
  );
}

/** Entra al final de la lista de espera. No promete ración. */
export function unirseAEspera(e: EstadoComedor, d: DatosPersona, actor = "Sistema"): Salida<{ posicion: number }> {
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio || !buscarBeneficiario(e, d.beneficiario)) return rechazar(e, "NO_EXISTE");
  if (servicio.estado !== "ABIERTO") return rechazar(e, "SERVICIO_NO_ABIERTO");
  if (tieneRacion(e, d.servicioId, d.beneficiario)) return rechazar(e, "YA_TIENE_RACION");
  if (posicionEnEspera(e, d.servicioId, d.beneficiario) !== null) return rechazar(e, "YA_EN_ESPERA");
  const orden = Math.max(0, ...e.espera.filter((x) => x.servicioId === d.servicioId).map((x) => x.orden)) + 1;
  const espera = [...e.espera, { beneficiario: d.beneficiario, servicioId: d.servicioId, orden, estado: "EN_ESPERA" as const }];
  const posicion = esperandoEn({ ...e, espera }, d.servicioId).length;
  return confirmar(
    e,
    { espera },
    { tipo: "ESPERA_UNIDO", detalle: `Entró a la lista de espera (puesto ${posicion})`, servicioId: d.servicioId },
    actor,
    { posicion },
  );
}
