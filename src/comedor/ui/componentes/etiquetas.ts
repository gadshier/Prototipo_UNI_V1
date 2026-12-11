import type { Modalidad, Reserva, Servicio } from "@/comedor/aplicacion";
import type { TonoEstado } from "@/compartido/componentes/ChipEstado";

export type Fecha = Servicio["fecha"];
export type TipoServicio = Servicio["tipo"];
export type EstadoReserva = Reserva["estado"];

export const NOMBRES_TIPO: Record<TipoServicio, string> = {
  DESAYUNO: "Desayuno",
  ALMUERZO: "Almuerzo",
  CENA: "Cena",
};

export const NOMBRES_FECHA: Record<Fecha, string> = {
  HOY: "Hoy",
  MANANA: "Mañana",
};

export function tituloServicio(servicio: Pick<Servicio, "tipo" | "fecha">): string {
  return `${NOMBRES_TIPO[servicio.tipo]} de ${servicio.fecha === "HOY" ? "hoy" : "mañana"}`;
}

export function nombreModalidad(modalidad: Modalidad): string {
  return modalidad === "LLEVAR" ? "Para llevar" : "Comer en el comedor";
}

export function infoEstadoServicio(estado: "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO"): {
  tono: TonoEstado;
  texto: string;
} {
  switch (estado) {
    case "ABIERTO":
      return { tono: "verde", texto: "Reservas abiertas" };
    case "COMPLETO":
      return { tono: "rojo", texto: "Sin cupos" };
    case "CERRADO":
      return { tono: "gris", texto: "Reservas cerradas" };
    case "PLANIFICADO":
      return { tono: "ambar", texto: "Por abrir" };
  }
}

export function infoEstadoReserva(estado: EstadoReserva): { tono: TonoEstado; texto: string } {
  switch (estado) {
    case "CONFIRMADA":
      return { tono: "verde", texto: "Confirmada" };
    case "ENTREGADA":
      return { tono: "acento", texto: "Entregada" };
    case "CANCELADA":
      return { tono: "gris", texto: "Cancelada" };
    case "VENCIDA":
      return { tono: "rojo", texto: "Vencida (no recogida)" };
  }
}

const ETIQUETAS_EVENTO: Record<string, string> = {
  RESERVA_CREADA: "Reserva creada",
  RESERVA_CANCELADA: "Reserva cancelada",
  RESERVA_VENCIDA: "Reserva vencida",
  ENTREGA_DIGITAL: "Entrega con reserva",
  ENTREGA_CONVENCIONAL: "Atención convencional",
  VALIDACION_RECHAZADA: "Validación rechazada",
  INTENCION_MARCADA: "Intención registrada",
  INTENCION_RETIRADA: "Intención retirada",
  ESPERA_UNIDO: "Ingreso a espera",
  SERVICIO_ABIERTO: "Reservas abiertas",
  SERVICIO_CERRADO: "Reservas cerradas",
  SERVICIO_EN_CURSO: "Servicio en puerta",
  ALTA_DEMANDA: "Alta demanda simulada",
  DOS_A_LA_VEZ: "Dos solicitudes a la vez",
  OFERTA_ACEPTADA: "Espera reasignada",
  CAPACIDAD_AJUSTADA: "Capacidad ajustada",
  TURNO_EDITADO: "Turno actualizado",
  AVISO_LIBERADAS: "Aviso publicado",
};

export function etiquetaEvento(tipo: string): string {
  return ETIQUETAS_EVENTO[tipo] ?? tipo;
}
