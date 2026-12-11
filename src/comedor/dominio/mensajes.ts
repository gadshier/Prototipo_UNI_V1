import type { Motivo } from "./tipos";

/** Texto por defecto para el usuario de cada motivo de rechazo (español del Perú, sin jerga). */
export const MENSAJES: Record<Motivo, string> = {
  NO_EXISTE: "No encontramos ese registro",
  SERVICIO_NO_ABIERTO: "Este servicio no está abierto",
  SIN_CUPO: "Ya no quedan raciones para este servicio",
  TURNO_LLENO: "Ese turno ya está lleno; elige otro",
  YA_TIENE_RACION: "Ya tienes una ración en este servicio",
  CODIGO_NO_VALIDO: "Código no válido",
  YA_ENTREGADA: "Ración ya entregada",
  SIN_RESERVA: "Sin reserva: ofrecer atención convencional",
  RESERVA_NO_VIGENTE: "Esta reserva fue cancelada o venció",
  MOTIVO_VACIO: "Escribe el motivo del ajuste",
  BAJO_LO_COMPROMETIDO: "No se puede: quedaría por debajo de lo ya reservado o entregado",
  HORAS_INCOHERENTES: "La hora de fin debe ser posterior a la de inicio",
  TRANSICION_NO_PERMITIDA: "Ese cambio de estado no está permitido",
  ESPERA_VACIA: "No hay nadie en la lista de espera",
  YA_EN_ESPERA: "Ya estás en la lista de espera",
};

/** `editarTurno`: el cambio dejaría menos sitios en los turnos que raciones disponibles. */
export const MENSAJE_TURNOS_INSUFICIENTES =
  "No se puede: los turnos quedarían con menos sitios libres que raciones disponibles";

/** `ajustarCapacidad` positivo: habría más raciones disponibles que sitios libres en los turnos. */
export const MENSAJE_AMPLIAR_TURNOS_PRIMERO =
  "No se puede: los turnos no tienen sitios libres para tantas raciones. Amplía primero un turno";

/** `simularDosALaVez`: quedan raciones, pero ningún turno tiene sitio. */
export const MENSAJE_SIN_TURNOS = "Todos los turnos están llenos: amplía un turno para simular";

/** Mensaje propio de la atención convencional cuando la persona ya tiene reserva. */
export const MENSAJE_TIENE_RESERVA = "Tiene reserva: pasa su carnet";
