// Consultas puras sobre el estado: búsquedas y contadores derivados.
// Principio rector: los contadores no se guardan; se calculan siempre desde los registros.
import { numeroDeReserva } from "./codigos";
import type {
  Contadores,
  EstadoComedor,
  EstadoMostrado,
  NivelDisponibilidad,
  Reserva,
  Servicio,
  Turno,
} from "./tipos";

export const UMBRAL_POCAS = 20;

export const buscarServicio = (e: EstadoComedor, servicioId: string): Servicio | undefined =>
  e.servicios.find((s) => s.id === servicioId);

export const buscarBeneficiario = (e: EstadoComedor, codigo: string) =>
  e.beneficiarios.find((b) => b.codigo === codigo);

export const buscarReserva = (e: EstadoComedor, codigo: string) => e.reservas.find((r) => r.codigo === codigo);

/** Turno por id, buscado en todos los servicios. */
export function buscarTurno(e: EstadoComedor, turnoId: string): { servicio: Servicio; turno: Turno } | undefined {
  for (const servicio of e.servicios) {
    const turno = servicio.turnos.find((t) => t.id === turnoId);
    if (turno) return { servicio, turno };
  }
  return undefined;
}

export const nombreDe = (e: EstadoComedor, codigo?: string): string =>
  (codigo && buscarBeneficiario(e, codigo)?.nombre) || "Sin identificar";

const reservasDe = (e: EstadoComedor, servicioId: string) => e.reservas.filter((r) => r.servicioId === servicioId);

export const reservaConfirmadaDe = (e: EstadoComedor, servicioId: string, beneficiario: string) =>
  e.reservas.find((r) => r.servicioId === servicioId && r.beneficiario === beneficiario && r.estado === "CONFIRMADA");

export const entregaDe = (e: EstadoComedor, servicioId: string, beneficiario: string) =>
  e.entregas.find((x) => x.servicioId === servicioId && x.beneficiario === beneficiario);

/** Regla «una ración por servicio»: reserva CONFIRMADA o entrega ya recibida. */
export const tieneRacion = (e: EstadoComedor, servicioId: string, beneficiario: string): boolean =>
  Boolean(reservaConfirmadaDe(e, servicioId, beneficiario) || entregaDe(e, servicioId, beneficiario));

export const tieneIntencion = (e: EstadoComedor, servicioId: string, beneficiario: string): boolean =>
  e.intenciones.some((i) => i.servicioId === servicioId && i.beneficiario === beneficiario);

/** La reserva más reciente de la persona en el servicio. */
export function reservaDe(e: EstadoComedor, servicioId: string, beneficiario: string): Reserva | undefined {
  return reservasDe(e, servicioId)
    .filter((r) => r.beneficiario === beneficiario)
    .sort((a, b) => numeroDeReserva(b.codigo) - numeroDeReserva(a.codigo))[0];
}

export function contadores(e: EstadoComedor, servicioId: string): Contadores {
  const planificadas = buscarServicio(e, servicioId)?.planificadas ?? 0;
  const ajustes = e.ajustes.filter((a) => a.servicioId === servicioId).reduce((s, a) => s + a.cantidad, 0);
  const capacidad = planificadas + ajustes;
  const reservas = reservasDe(e, servicioId);
  const cuenta = (estado: Reserva["estado"]) => reservas.filter((r) => r.estado === estado).length;
  const entregas = e.entregas.filter((x) => x.servicioId === servicioId);
  const retenidas = cuenta("CONFIRMADA");
  const entregadasDigital = entregas.filter((x) => x.canal === "DIGITAL").length;
  return {
    planificadas,
    capacidad,
    retenidas,
    entregadas: entregas.length,
    entregadasDigital,
    entregadasConvencional: entregas.length - entregadasDigital,
    paraLlevar: entregas.filter((x) => x.modalidad === "LLEVAR").length,
    disponibles: capacidad - retenidas - entregas.length,
    noShow: cuenta("VENCIDA"),
    canceladas: cuenta("CANCELADA"),
  };
}

export const disponibles = (e: EstadoComedor, servicioId: string) => contadores(e, servicioId).disponibles;

/** Reservas CONFIRMADA + ENTREGADA del turno. La atención convencional no ocupa turno. */
export const ocupacion = (e: EstadoComedor, turnoId: string): number =>
  e.reservas.filter((r) => r.turnoId === turnoId && (r.estado === "CONFIRMADA" || r.estado === "ENTREGADA")).length;

export function ocupacionTurnos(e: EstadoComedor, servicioId: string) {
  const servicio = buscarServicio(e, servicioId);
  return (servicio?.turnos ?? []).map((turno) => {
    const ocupados = ocupacion(e, turno.id);
    return {
      turno,
      ocupacion: ocupados,
      libres: Math.max(0, turno.capacidad - ocupados),
      lleno: ocupados >= turno.capacidad,
    };
  });
}

/** Primer turno del servicio con sitio, si hay. */
export const primerTurnoConSitio = (e: EstadoComedor, servicioId: string): Turno | undefined =>
  ocupacionTurnos(e, servicioId).find((t) => !t.lleno)?.turno;

/** COMPLETO si está ABIERTO y sin raciones; si no, el estado guardado. COMPLETO nunca se guarda. */
export function estadoMostrado(e: EstadoComedor, servicioId: string): EstadoMostrado {
  const estado = buscarServicio(e, servicioId)?.estado ?? "PLANIFICADO";
  return estado === "ABIERTO" && disponibles(e, servicioId) <= 0 ? "COMPLETO" : estado;
}

export function nivelDisponibilidad(e: EstadoComedor, servicioId: string): NivelDisponibilidad {
  const quedan = disponibles(e, servicioId);
  if (quedan <= 0) return "AGOTADO";
  return quedan <= UMBRAL_POCAS ? "POCAS" : "HAY";
}

/** Entradas que siguen esperando (EN_ESPERA u OFERTA_ENVIADA), por orden de llegada. */
export const esperandoEn = (e: EstadoComedor, servicioId: string) =>
  e.espera
    .filter((x) => x.servicioId === servicioId && x.estado !== "ACEPTADA")
    .sort((a, b) => a.orden - b.orden);

/** Posición (desde 1) en la lista de espera, o `null` si no está esperando. */
export function posicionEnEspera(e: EstadoComedor, servicioId: string, beneficiario: string): number | null {
  const indice = esperandoEn(e, servicioId).findIndex((x) => x.beneficiario === beneficiario);
  return indice === -1 ? null : indice + 1;
}
