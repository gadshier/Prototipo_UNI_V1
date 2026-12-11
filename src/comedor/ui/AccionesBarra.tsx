"use client";

import { useHidratado } from "@/compartido/estado";
import { AccionesBarraSincronizada } from "./componentes/AccionesBarraSincronizada";

/** Acciones fijas de la barra de Comedor; solo monta el sincronizador en el navegador. */
export function AccionesBarra() {
  const hidratado = useHidratado();
  if (!hidratado) return null;
  return <AccionesBarraSincronizada />;
}
