// Almacén del Comedor (Zustand + localStorage) y actor de la bitácora.
import { crearAlmacen } from "@/compartido/estado";
import type { EstadoComedor } from "@/comedor/dominio";
import { VERSION_SEMILLA, crearSemilla } from "@/comedor/datos";

export const CLAVE_ALMACEN = "uni-comedor-v2";

/** Lo que guarda el almacén: el estado del dominio más el reinicio (que usa `ui/AccionesBarra.tsx`). */
export type EstadoAlmacen = EstadoComedor & { reiniciarDemo: () => void };

/**
 * Almacén único del Comedor. La versión cambia con la semilla, así que un estado
 * guardado con otra versión se descarta y se arranca de la semilla.
 */
export const almacen = crearAlmacen<EstadoAlmacen>(
  CLAVE_ALMACEN,
  (set) => ({
    ...crearSemilla(),
    // Mezcla (sin reemplazar) para conservar esta función; la semilla trae todas las claves.
    reiniciarDemo: () => set(crearSemilla()),
  }),
  { version: VERSION_SEMILLA },
);

/** Hook de lectura para la UI: `useComedor((e) => selectores.contadores(e, id))`. */
export function useComedor<T>(selector: (e: EstadoComedor) => T): T {
  return almacen(selector);
}

let actorActual = "Sistema";

/**
 * Fija el actor de la bitácora (el rol de la ruta activa). Vive fuera del estado
 * guardado: el rol es la ruta, no un dato. Lo llama `ui/AccionesBarra.tsx`.
 */
export function fijarActor(etiqueta: string): void {
  actorActual = etiqueta;
}

export const actor = (): string => actorActual;
