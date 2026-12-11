export {
  CLAVE_REINICIO,
  anunciarReinicio,
  crearAlmacen,
  iniciarPersistencia,
  useAlmacenSincronizado,
  type AlmacenPersistente,
  type OpcionesAlmacen,
  type OpcionesSincronizacion,
} from "./almacen";
// `volcarPendientes`: guarda ya lo que las escrituras espaciadas tienen en espera
// (llamarla tras una acción explícita del usuario). No escribe nada si un reinicio
// detuvo las escrituras.
export { PREFIJO_DEMO, borrarDemosGuardadas, volcarPendientes } from "./almacenamientoSeguro";
export { PARAMETRO_REINICIO, reiniciarYRecargar, urlSinReiniciar } from "./reinicioDemo";
export { useAccionUnica } from "./useAccionUnica";
export { useHidratado } from "./useHidratado";
