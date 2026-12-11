"use client";

import { Fragment, type ReactNode } from "react";
import { almacen } from "@/comedor/aplicacion";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { useAlmacenSincronizado } from "@/compartido/estado";
import { useEpocaReinicio } from "./reinicioPantallas";

/**
 * Espera a que el almacén termine de recuperar localStorage antes de mostrar las
 * pantallas, y las vuelve a montar en cada «Reiniciar demo» (sin estado local viejo).
 */
export function SincronizadorComedor({ children }: { children: ReactNode }) {
  const listo = useAlmacenSincronizado(almacen);
  const epoca = useEpocaReinicio();
  if (!listo) return <CargandoDemo />;
  return <Fragment key={epoca}>{children}</Fragment>;
}
