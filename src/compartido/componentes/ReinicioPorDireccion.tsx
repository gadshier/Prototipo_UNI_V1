"use client";

import { useEffect } from "react";
import { reiniciarYRecargar, urlSinReiniciar } from "@/compartido/estado/reinicioDemo";

type Props = {
  /** Solo para pruebas: cómo navegar (por defecto, recarga completa). */
  navegar?: (destino: string) => void;
};

/**
 * Reinicio de emergencia por dirección: abrir cualquier ruta con `?reiniciar=1`
 * borra lo guardado de las demos (`uni-*`) y recarga la misma ruta sin el
 * parámetro, ya con la semilla. Se monta una sola vez en el layout raíz.
 *
 * Lee `window.location` en un efecto (no `useSearchParams`, que en la
 * exportación estática exige un `Suspense`). No pinta nada.
 */
export function ReinicioPorDireccion({ navegar }: Props) {
  useEffect(() => {
    const destino = urlSinReiniciar(window.location.href);
    if (destino !== null) reiniciarYRecargar(destino, navegar);
  }, [navegar]);
  return null;
}
