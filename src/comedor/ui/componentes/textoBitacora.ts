import { MENSAJES } from "@/comedor/aplicacion";
import { ATENCION_CONVENCIONAL_VISIBLE } from "./interruptores";

/** Texto neutro para el rechazo SIN_RESERVA cuando la atención convencional está oculta. */
export const SIN_RESERVA_NEUTRO = "Sin reserva en este servicio";

/**
 * Detalle de un evento tal como se muestra en pantalla. El mensaje del dominio
 * (`MENSAJES.SIN_RESERVA`, «…: ofrecer atención convencional») no se toca; con el interruptor
 * apagado la pantalla no sugiere una acción que no existe (O1-C2, menor 3).
 */
export function detalleVisible(detalle: string, convencionalVisible = ATENCION_CONVENCIONAL_VISIBLE): string {
  if (convencionalVisible) return detalle;
  return detalle.split(MENSAJES.SIN_RESERVA).join(SIN_RESERVA_NEUTRO);
}
