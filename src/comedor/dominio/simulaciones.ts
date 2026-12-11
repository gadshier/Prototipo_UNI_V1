// Simulaciones de demanda para la presentación.
// Cada simulación deja UN solo evento resumen y adelanta el reloj 1 minuto en total.
import { plural } from "./plural";
import { carnetFicticio } from "./codigos";
import { buscarServicio, disponibles, primerTurnoConSitio } from "./consultas";
import { aplicarReserva, motivoParaNoReservar } from "./reservas";
import { MENSAJE_SIN_TURNOS } from "./mensajes";
import { confirmar, rechazar } from "./salida";
import type { Beneficiario, EstadoComedor, Reserva, Salida } from "./tipos";

/** Crea un beneficiario ficticio nuevo (`2027` + correlativo + `F`). */
function crearFicticio(e: EstadoComedor): { estado: EstadoComedor; beneficiario: Beneficiario } {
  const n = e.siguienteFicticio;
  const beneficiario = { codigo: carnetFicticio(n), nombre: `Estudiante simulado ${String(n).padStart(4, "0")}` };
  return {
    estado: { ...e, beneficiarios: [...e.beneficiarios, beneficiario], siguienteFicticio: n + 1 },
    beneficiario,
  };
}

/** Reserva para un ficticio nuevo en el primer turno con sitio. `null` si no queda turno libre. */
function reservarFicticio(e: EstadoComedor, servicioId: string): { estado: EstadoComedor; reserva: Reserva } | null {
  const turno = primerTurnoConSitio(e, servicioId);
  if (!turno) return null;
  const { estado, beneficiario } = crearFicticio(e);
  return aplicarReserva(estado, { servicioId, beneficiario: beneficiario.codigo, modalidad: "COMEDOR", turnoId: turno.id });
}

/** Crea reservas ficticias hasta que queden `objetivo` raciones (o no haya turnos con sitio). */
function rellenarHasta(e: EstadoComedor, servicioId: string, objetivo: number): { estado: EstadoComedor; creadas: number } {
  let estado = e;
  let creadas = 0;
  while (disponibles(estado, servicioId) > objetivo) {
    const paso = reservarFicticio(estado, servicioId);
    if (!paso) break;
    estado = paso.estado;
    creadas++;
  }
  return { estado, creadas };
}

const RACIONES_TRAS_ALTA_DEMANDA = 5;

export function simularAltaDemanda(
  e: EstadoComedor,
  d: { servicioId: string },
  actor = "Sistema",
): Salida<{ creadas: number }> {
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio) return rechazar(e, "NO_EXISTE");
  if (servicio.estado !== "ABIERTO") return rechazar(e, "SERVICIO_NO_ABIERTO");
  const { estado, creadas } = rellenarHasta(e, d.servicioId, RACIONES_TRAS_ALTA_DEMANDA);
  if (creadas === 0) return { estado: e, resultado: { ok: true, creadas: 0 } };
  return confirmar(
    estado,
    {},
    { tipo: "ALTA_DEMANDA", detalle: `Alta demanda simulada: ${plural(creadas, "reserva nueva", "reservas nuevas")}`, servicioId: d.servicioId },
    actor,
    { creadas },
  );
}

type DatosDosALaVez = { confirmada: Reserva; rechazada: { beneficiario: Beneficiario; motivo: "SIN_CUPO" } };

/**
 * Deja una sola ración y procesa, en orden fijo, dos solicitudes de dos ficticios nuevos:
 * la primera se confirma y la segunda se rechaza con SIN_CUPO. Simula la regla; la
 * garantía con miles de solicitudes reales la da el servidor de la fase contratada.
 */
export function simularDosALaVez(e: EstadoComedor, d: { servicioId: string }, actor = "Sistema"): Salida<DatosDosALaVez> {
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio) return rechazar(e, "NO_EXISTE");
  if (servicio.estado !== "ABIERTO") return rechazar(e, "SERVICIO_NO_ABIERTO");
  if (disponibles(e, d.servicioId) <= 0) return rechazar(e, "SIN_CUPO");

  const relleno = rellenarHasta(e, d.servicioId, 1);
  const primera = reservarFicticio(relleno.estado, d.servicioId);
  // Solo ocurre si se editaron los turnos y ya no queda ninguno con sitio.
  if (!primera || disponibles(relleno.estado, d.servicioId) !== 1) return rechazar(e, "TURNO_LLENO", MENSAJE_SIN_TURNOS);

  // La segunda pasa por la misma regla de `reservar` cuando ya no quedan raciones.
  const segunda = crearFicticio(primera.estado);
  const motivo = motivoParaNoReservar(segunda.estado, {
    servicioId: d.servicioId,
    beneficiario: segunda.beneficiario.codigo,
    modalidad: "COMEDOR",
    turnoId: primera.reserva.turnoId,
  });
  if (motivo !== "SIN_CUPO") return rechazar(e, motivo ?? "SIN_CUPO"); // no ocurre: disponibles ya es 0
  return confirmar(
    segunda.estado,
    {},
    {
      tipo: "DOS_A_LA_VEZ",
      detalle: `Dos solicitudes por la última ración: ${primera.reserva.codigo} confirmada, la otra sin cupo`,
      servicioId: d.servicioId,
      reservaCodigo: primera.reserva.codigo,
    },
    actor,
    { confirmada: primera.reserva, rechazada: { beneficiario: segunda.beneficiario, motivo: "SIN_CUPO" as const } },
  );
}
