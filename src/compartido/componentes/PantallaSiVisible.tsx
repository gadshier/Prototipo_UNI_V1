import type { ReactNode } from "react";
import { esRutaVisible, rutaPrincipal } from "@/compartido/rutasVisibles";
import { Redireccion } from "./Redireccion";

type Props = {
  /** Ruta de esta pantalla, con barra final (la misma clave que en `PANTALLAS_VISIBLES`). */
  ruta: string;
  children: ReactNode;
};

/**
 * Muestra la pantalla solo si está activada en `src/compartido/rutasVisibles.ts`.
 * Si está oculta, lleva a la pantalla principal del rol (nunca un «en construcción»).
 * La lista es fija al compilar: el HTML estático ya sale con la redirección.
 */
export function PantallaSiVisible({ ruta, children }: Props) {
  if (esRutaVisible(ruta)) return children;
  return <Redireccion a={rutaPrincipal(ruta)} texto="Ir a la pantalla principal" />;
}
