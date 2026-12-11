import { crearAlmacen } from "@/compartido/estado";
import { RUTAS } from "../datos/rutas";
import { crearEstadoInicial } from "../datos/semilla";
import type { EstadoBurra } from "../dominio/tipos";
import { sanearEstado } from "./saneamiento";

export type AlmacenBurra = EstadoBurra & {
  reiniciarDemo: () => void;
};

let actorActual = "Sistema";

/** Define el actor registrado en los eventos de bitácora (fuera del estado persistido). */
export function fijarActor(etiqueta: string): void {
  actorActual = etiqueta || "Sistema";
}

export function obtenerActor(): string {
  return actorActual;
}

export const almacen = crearAlmacen<AlmacenBurra>(
  "uni-burra-v2",
  (set) => ({
    ...crearEstadoInicial(),
    reiniciarDemo: () => {
      set(crearEstadoInicial());
    },
  }),
  { version: 3, guardarCadaMs: 3000 },
);

// Al terminar cada hidratación (arranque, F5 u otra ventana) se repara lo guardado
// que tenga forma válida pero contenido imposible; así ninguna consulta lanza.
almacen.persist.onFinishHydration((estado) => {
  const saneado = sanearEstado(estado, RUTAS, crearEstadoInicial);
  if (saneado !== estado) almacen.setState(saneado);
});

/**
 * Hook de lectura para la UI: `useBurra((e) => selectores.flota(e))`.
 * Pasar siempre un selector de `selectores` (están memorizados por estado) o un
 * valor primitivo; un selector que arme un arreglo u objeto nuevo en cada llamada
 * provoca «Maximum update depth exceeded».
 */
export function useBurra<T>(selector: (e: EstadoBurra) => T): T {
  return almacen(selector);
}
