// Reglas de los servicios: abrir/cerrar reservas, servicio en curso y vencimientos.
// Los estados cambian al ejecutar estas reglas.
import { numeroDeReserva } from "./codigos";
import { buscarReserva, buscarServicio, nombreDe } from "./consultas";
import { cerrarReserva } from "./reservas";
import { conEvento, confirmar, rechazar } from "./salida";
import type { EstadoComedor, EstadoServicio, Reserva, Salida } from "./tipos";

const TRANSICIONES: Record<EstadoServicio, EstadoServicio[]> = {
  PLANIFICADO: ["ABIERTO"],
  ABIERTO: ["CERRADO"],
  CERRADO: ["ABIERTO"],
};

function cambiarEstado(e: EstadoComedor, servicioId: string, destino: EstadoServicio, actor: string): Salida {
  const servicio = buscarServicio(e, servicioId);
  if (!servicio) return rechazar(e, "NO_EXISTE");
  if (!TRANSICIONES[servicio.estado].includes(destino)) return rechazar(e, "TRANSICION_NO_PERMITIDA");
  const servicios = e.servicios.map((s) => (s.id === servicioId ? { ...s, estado: destino } : s));
  const abierto = destino === "ABIERTO";
  return confirmar(
    e,
    { servicios },
    {
      tipo: abierto ? "SERVICIO_ABIERTO" : "SERVICIO_CERRADO",
      detalle: abierto ? "Reservas abiertas" : "Reservas cerradas",
      servicioId,
    },
    actor,
    {},
  );
}

export const abrirReservas = (e: EstadoComedor, d: { servicioId: string }, actor = "Sistema") =>
  cambiarEstado(e, d.servicioId, "ABIERTO", actor);

/** Cerrar no vence reservas: se pueden seguir validando. */
export const cerrarReservas = (e: EstadoComedor, d: { servicioId: string }, actor = "Sistema") =>
  cambiarEstado(e, d.servicioId, "CERRADO", actor);

/** Cambia el servicio que atiende la puerta. Deja evento, pero NO mueve el reloj. */
export function cambiarServicioEnCurso(e: EstadoComedor, d: { servicioId: string }, actor = "Sistema"): Salida {
  if (!buscarServicio(e, d.servicioId)) return rechazar(e, "NO_EXISTE");
  const estado = conEvento(
    { ...e, servicioEnCursoId: d.servicioId },
    { tipo: "SERVICIO_EN_CURSO", detalle: "Cambio del servicio en la puerta", servicioId: d.servicioId },
    actor,
  );
  return { estado, resultado: { ok: true } };
}

/** Sin código: la CONFIRMADA de menor código del servicio que no sea de la persona en sesión. */
function reservaAVencer(e: EstadoComedor, servicioId: string): Reserva | undefined {
  return e.reservas
    .filter((r) => r.servicioId === servicioId && r.estado === "CONFIRMADA" && r.beneficiario !== e.sesion)
    .sort((a, b) => numeroDeReserva(a.codigo) - numeroDeReserva(b.codigo))[0];
}

/** La reserva pasa a VENCIDA (no recogida) y su ración vuelve a estar disponible. */
export function simularVencimiento(
  e: EstadoComedor,
  d: { servicioId: string; codigo?: string },
  actor = "Sistema",
): Salida<{ reserva: Reserva }> {
  const servicio = buscarServicio(e, d.servicioId);
  if (!servicio) return rechazar(e, "NO_EXISTE");
  if (servicio.estado === "PLANIFICADO") return rechazar(e, "SERVICIO_NO_ABIERTO");
  const elegida = d.codigo === undefined ? reservaAVencer(e, d.servicioId) : buscarReserva(e, d.codigo.trim().toUpperCase());
  if (!elegida || elegida.servicioId !== d.servicioId) return rechazar(e, "NO_EXISTE");
  if (elegida.estado !== "CONFIRMADA") return rechazar(e, "RESERVA_NO_VIGENTE");
  const { reservas, reserva } = cerrarReserva(e, elegida.codigo, "VENCIDA");
  // Liberación automática (O1-C, letra L): con el servicio abierto, el aviso «Hay raciones liberadas»
  // a las estudiantes sale solo, sin que el administrador lo publique a mano.
  const avisoAutomatico = servicio.estado === "ABIERTO";
  return confirmar(
    e,
    avisoAutomatico ? { reservas, avisoLiberadas: { servicioId: d.servicioId, hora: e.reloj } } : { reservas },
    {
      tipo: "RESERVA_VENCIDA",
      detalle: `Reserva ${reserva.codigo} de ${nombreDe(e, reserva.beneficiario)} no recogida; ración liberada${
        avisoAutomatico ? " y aviso a estudiantes publicado (simulado)" : ""
      }`,
      servicioId: d.servicioId,
      reservaCodigo: reserva.codigo,
    },
    actor,
    { reserva },
  );
}
