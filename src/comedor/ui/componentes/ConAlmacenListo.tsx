"use client";

import type { ReactNode } from "react";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { useHidratado } from "@/compartido/estado";
import { SincronizadorComedor } from "./SincronizadorComedor";

/**
 * Evita acceder a `almacen.persist` durante el prerenderizado estático en Node
 * (donde `localStorage` no existe) y muestra `CargandoDemo` hasta completar la lectura.
 */
export function ConAlmacenListo({ children }: { children: ReactNode }) {
  const hidratado = useHidratado();
  if (!hidratado) return <CargandoDemo />;
  return <SincronizadorComedor>{children}</SincronizadorComedor>;
}
