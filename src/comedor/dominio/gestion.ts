// Reglas del administrador: lista de espera, capacidad, turnos y aviso de liberadas.
import { formatearHora, numeroDeReserva } from "./codigos";
import {
  buscarServicio,
  buscarTurno,
  contadores,
  disponibles,
  esperandoEn,
  nombreDe,
  ocupacion,
  ocupacionTurnos,
  primerTurnoConSitio,
  tieneRacion,
} from "./consultas";
import { aplicarReserva, motivoParaNoReservar } from "./reservas";
import { MENSAJE_AMPLIAR_TURNOS_PRIMERO, MENSAJE_TURNOS_INSUFICIENTES } from "./mensajes";
import { confirmar, rechazar } from "./salida";
import { MAX_CAPACIDAD_SERVICIO, MAX_CAPACIDAD_TURNO, MENSAJE_TOPE_SERVICIO, MENSAJE_TOPE_TURNO } from "./topes";
import type { EstadoComedor, Reserva, Salida } from "./tipos";

/** Suma de sitios libres en todos los turnos del servicio. */
function libresEnTurnos(e: EstadoComedor, servicioId: string): number {
  return ocupacionTurnos(e, servicioId).reduce((s, t) => s + t.libres, 0);
}

/** Reserva VENCIDA más reciente del servicio que todavía no se reasignó a nadie. */
function vencidaSinEnlazar(e: EstadoComedor, servicioId: string): Reserva | undefined {
  const enlazadas = new Set(e.reservas.map((r) => r.reasignadaDe).filter(Boolean));
  return e.reservas
    .filter((r) => r.servicioId === servicioId && r.estado === "VENCIDA" && !enlazadas.has(r.codigo))
    .sort((a, b) => (b.cerradaEn ?? 0) - (a.cerradaEn ?? 0) || numeroDeReserva(b.codigo) - numeroDeReserva(a.codigo))[0];
}

/**
 * Paso único «Ofrecer y aceptar (simulado)»: la primera persona EN_ESPERA reserva
 * (comedor, primer turno con sitio), su entrada queda ACEPTADA y la reserva se enlaza
 * con la vencida más reciente aún libre, si existe.
 */
export function aceptarOfertaDeEspera(
  e: EstadoComedor,
  d: { servicioId: string },
  actor = "Sistema",
): Salida<{ reserva: Reserva }> {
  // Se salta a quien ya tiene ración (no debería seguir en la lista, pero no puede bloquearla).
  const entrada = esperandoEn(e, d.servicioId).find(
    (x) => x.estado === "EN_ESPERA" && !tieneRacion(e, d.servicioId, x.beneficiario),
  );
  if (!entrada) return rechazar(e, "ESPERA_VACIA");
  const turno = primerTurnoConSitio(e, d.servicioId) ?? buscarServicio(e, d.servicioId)?.turnos[0];
  const datos = { servicioId: d.servicioId, beneficiario: entrada.beneficiario, modalidad: "COMEDOR" as const, turnoId: turno?.id ?? "" };
  const motivo = motivoParaNoReservar(e, datos);
  if (motivo) return rechazar(e, motivo);

  // Primero se marca ACEPTADA para que `aplicarReserva` no la saque de la lista.
  const espera = e.espera.map((x) => (x === entrada ? { ...x, estado: "ACEPTADA" as const } : x));
  const creada = aplicarReserva({ ...e, espera }, datos);
  const origen = vencidaSinEnlazar(e, d.servicioId);
  const reserva: Reserva = origen ? { ...creada.reserva, reasignadaDe: origen.codigo } : creada.reserva;
  const reservas = creada.estado.reservas.map((r) => (r.codigo === reserva.codigo ? reserva : r));
  return confirmar(
    creada.estado,
    { reservas },
    {
      tipo: "OFERTA_ACEPTADA",
      detalle: `${nombreDe(e, entrada.beneficiario)} aceptó la ración liberada${origen ? ` de ${origen.codigo}` : ""} (simulado)`,
      servicioId: d.servicioId,
      reservaCodigo: reserva.codigo,
    },
    actor,
    { reserva },
  );
}

/** Registra un ajuste (±) de la capacidad del servicio, con motivo obligatorio. */
export function ajustarCapacidad(
  e: EstadoComedor,
  d: { servicioId: string; cantidad: number; motivo: string },
  actor = "Sistema",
): Salida {
  if (!buscarServicio(e, d.servicioId)) return rechazar(e, "NO_EXISTE");
  const motivo = d.motivo.trim();
  if (!motivo) return rechazar(e, "MOTIVO_VACIO");
  if (!Number.isInteger(d.cantidad) || contadores(e, d.servicioId).capacidad + d.cantidad > MAX_CAPACIDAD_SERVICIO) {
    return rechazar(e, "TRANSICION_NO_PERMITIDA", MENSAJE_TOPE_SERVICIO);
  }
  if (disponibles(e, d.servicioId) + d.cantidad < 0) return rechazar(e, "BAJO_LO_COMPROMETIDO");
  // Ampliar no puede dejar raciones que nadie podría reservar por falta de sitio en los turnos.
  if (d.cantidad > 0 && libresEnTurnos(e, d.servicioId) < disponibles(e, d.servicioId) + d.cantidad) {
    return rechazar(e, "BAJO_LO_COMPROMETIDO", MENSAJE_AMPLIAR_TURNOS_PRIMERO);
  }
  const ajuste = { servicioId: d.servicioId, cantidad: d.cantidad, motivo, actor, hora: e.reloj };
  const signo = d.cantidad > 0 ? "+" : "";
  return confirmar(
    e,
    { ajustes: [...e.ajustes, ajuste] },
    { tipo: "CAPACIDAD_AJUSTADA", detalle: `Capacidad ${signo}${d.cantidad}: ${motivo}`, servicioId: d.servicioId },
    actor,
    {},
  );
}

export function editarTurno(
  e: EstadoComedor,
  d: { turnoId: string; inicio: number; fin: number; capacidad: number },
  actor = "Sistema",
): Salida {
  const hallado = buscarTurno(e, d.turnoId);
  if (!hallado) return rechazar(e, "NO_EXISTE");
  if (!Number.isInteger(d.capacidad) || d.capacidad > MAX_CAPACIDAD_TURNO) {
    return rechazar(e, "TRANSICION_NO_PERMITIDA", MENSAJE_TOPE_TURNO);
  }
  if (d.fin <= d.inicio) return rechazar(e, "HORAS_INCOHERENTES");
  if (d.capacidad < ocupacion(e, d.turnoId)) return rechazar(e, "BAJO_LO_COMPROMETIDO");
  const turno = { id: d.turnoId, inicio: d.inicio, fin: d.fin, capacidad: d.capacidad };
  const servicios = e.servicios.map((s) =>
    s.id === hallado.servicio.id ? { ...s, turnos: s.turnos.map((t) => (t.id === d.turnoId ? turno : t)) } : s,
  );
  // Al reducir, los sitios libres de los turnos deben seguir cubriendo las raciones disponibles;
  // si no, quedarían raciones que nadie puede reservar y las simulaciones se trabarían.
  // Ampliar (o mantener) siempre se permite: nunca empeora esa cobertura.
  if (
    d.capacidad < hallado.turno.capacidad &&
    libresEnTurnos({ ...e, servicios }, hallado.servicio.id) < disponibles(e, hallado.servicio.id)
  ) {
    return rechazar(e, "BAJO_LO_COMPROMETIDO", MENSAJE_TURNOS_INSUFICIENTES);
  }
  const horario = `${formatearHora(d.inicio)}–${formatearHora(d.fin)}`;
  return confirmar(
    e,
    { servicios },
    { tipo: "TURNO_EDITADO", detalle: `Turno ${horario}: capacidad ${d.capacidad}`, servicioId: hallado.servicio.id },
    actor,
    {},
  );
}

/** Publica el aviso simulado «Hay raciones liberadas». */
export function avisarRacionesLiberadas(e: EstadoComedor, d: { servicioId: string }, actor = "Sistema"): Salida {
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio) return rechazar(e, "NO_EXISTE");
  // Avisar de cupos que nadie puede reservar confundiría a la estudiante.
  if (servicio.estado !== "ABIERTO") return rechazar(e, "SERVICIO_NO_ABIERTO");
  if (disponibles(e, d.servicioId) <= 0) return rechazar(e, "SIN_CUPO");
  return confirmar(
    e,
    { avisoLiberadas: { servicioId: d.servicioId, hora: e.reloj } },
    { tipo: "AVISO_LIBERADAS", detalle: "Aviso «Hay raciones liberadas» publicado (simulado)", servicioId: d.servicioId },
    actor,
    {},
  );
}

/**
 * Criterio único de vigencia del aviso (Admin Espera y Estudiante): su servicio sigue ABIERTO
 * y con raciones disponibles. Es la misma regla con la que se permite publicarlo.
 */
export function avisoLiberadasVigente(e: EstadoComedor): EstadoComedor["avisoLiberadas"] {
  const aviso = e.avisoLiberadas;
  if (!aviso) return null;
  const servicio = buscarServicio(e, aviso.servicioId);
  if (!servicio || servicio.estado !== "ABIERTO" || disponibles(e, aviso.servicioId) <= 0) return null;
  return aviso;
}

/**
 * Borra el aviso en cuanto deja de estar vigente (servicio cerrado o agotado), para que no
 * reaparezca solo al reabrir o tras un vencimiento. Se aplica después de cada operación.
 */
export const depurarAvisoLiberadas = (e: EstadoComedor): EstadoComedor =>
  e.avisoLiberadas != null && avisoLiberadasVigente(e) === null ? { ...e, avisoLiberadas: null } : e;

/** La estudiante cierra la banda del aviso. No es una operación del negocio: sin evento ni reloj. */
export const cerrarAvisoLiberadas = (e: EstadoComedor): EstadoComedor =>
  e.avisoLiberadas == null ? e : { ...e, avisoLiberadas: null };
