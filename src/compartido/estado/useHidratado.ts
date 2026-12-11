import { useSyncExternalStore } from "react";

const suscribirNada = () => () => {};

/**
 * `false` al generar el HTML estático y en el primer render de hidratación;
 * `true` después, ya en el navegador. Úsalo para mostrar datos que dependen
 * de localStorage, de la ventana o de la hora sin errores de hidratación.
 */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    suscribirNada,
    () => true,
    () => false,
  );
}
