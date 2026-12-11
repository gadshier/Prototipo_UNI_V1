// Dominio del Comedor: tipos y reglas puras y deterministas.
// Forma de cada regla: `(estado, argumentos, actor) → { estado, resultado }`.
export * from "./tipos";
export * from "./codigos";
export * from "./consultas";
export { MENSAJES, MENSAJE_TIENE_RESERVA } from "./mensajes";
export { aplicarReserva, cancelarReserva, motivoParaNoReservar, registrarIntencion, reservar, unirseAEspera } from "./reservas";
export type { DatosReserva } from "./reservas";
export { atencionConvencional, validarEntrega } from "./puerta";
export { abrirReservas, cambiarServicioEnCurso, cerrarReservas, simularVencimiento } from "./servicios";
export { simularAltaDemanda, simularDosALaVez } from "./simulaciones";
export { bitacora, lineaDeTiempo, listaEspera, reservasConfirmadas, serieHoraria, ultimasEntregas } from "./vistas";
export { comprobarInvariantes } from "./invariantes";
export { MAX_CAPACIDAD_SERVICIO, MAX_CAPACIDAD_TURNO } from "./topes";
export { plural } from "./plural";
export {
  aceptarOfertaDeEspera,
  ajustarCapacidad,
  avisarRacionesLiberadas,
  avisoLiberadasVigente,
  cerrarAvisoLiberadas,
  depurarAvisoLiberadas,
  editarTurno,
} from "./gestion";
// Añadido A2: menús por fecha y no recogidos.
export * from "./fechas";
export {
  HORA_PUBLICACION,
  claveMenu,
  estadoInicialMenu,
  estadoMenuMostrado,
  guardarMenu,
  menusGuardados,
  motivoAccionMenu,
  publicacionVencida,
  textoPublicacion,
} from "./menus";
export type { DatosGuardarMenu } from "./menus";
export { decidirNoRecogido, decisionesGuardadas, filasNoRecogidos, motivoDecision, textoReincidencia } from "./noRecogidos";
export type { FilaNoRecogido, InfoNoRecogido } from "./noRecogidos";
