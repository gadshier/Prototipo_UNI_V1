"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { almacen, fijarActor } from "@/comedor/aplicacion";
import { useAlmacenSincronizado } from "@/compartido/estado";
import { BotonReiniciarComedor } from "./BotonReiniciarComedor";

function rolSegunRuta(ruta: string | null): string {
  if (!ruta) return "Estudiante";
  if (ruta.startsWith("/comedor/operador")) return "Operador";
  if (ruta.startsWith("/comedor/admin")) return "Administrador";
  if (ruta.startsWith("/comedor/estudiante")) return "Estudiante";
  return "Sistema";
}

/** Sincroniza el almacén del Comedor en el navegador, fija el actor y muestra el reinicio discreto (con confirmación). */
export function AccionesBarraSincronizada() {
  const ruta = usePathname();
  useAlmacenSincronizado(almacen);

  useEffect(() => {
    fijarActor(rolSegunRuta(ruta));
  }, [ruta]);

  return <BotonReiniciarComedor />;
}
