// Ayudas para que todas las reglas devuelvan lo mismo: `{ estado, resultado }`.
// Convención del reloj: el evento lleva la hora del reloj ANTES de la operación y,
// si la operación tuvo éxito, el reloj avanza 1 minuto. Los rechazos no lo mueven.
import { MENSAJES } from "./mensajes";
import type { EstadoComedor, Evento, Motivo, Salida } from "./tipos";

export type NuevoEvento = Omit<Evento, "hora" | "actor">;

/** Rechazo genérico: devuelve el MISMO estado (nada cambia, el reloj tampoco). */
export function rechazar(estado: EstadoComedor, motivo: Motivo, mensaje = MENSAJES[motivo]): Salida<never> {
  return { estado, resultado: { ok: false, motivo, mensaje } };
}

/** Añade un evento con la hora actual del reloj, sin moverlo. */
export function conEvento(estado: EstadoComedor, evento: NuevoEvento, actor: string): EstadoComedor {
  return { ...estado, eventos: [...estado.eventos, { hora: estado.reloj, actor, ...evento }] };
}

/** Éxito: aplica los cambios, deja el evento y adelanta el reloj 1 minuto. */
export function confirmar<T extends object>(
  estado: EstadoComedor,
  cambios: Partial<EstadoComedor>,
  evento: NuevoEvento,
  actor: string,
  datos: T,
): Salida<T> {
  const conCambios = conEvento({ ...estado, ...cambios }, evento, actor);
  return { estado: { ...conCambios, reloj: estado.reloj + 1 }, resultado: { ok: true, ...datos } };
}
