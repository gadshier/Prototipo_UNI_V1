"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  acciones,
  almacen,
  fijarActor,
  useRelojBurra,
} from "@/burra/aplicacion";
import { BotonReiniciarDemo } from "@/compartido/componentes/BotonReiniciarDemo";
import { useAlmacenSincronizado } from "@/compartido/estado";
import {
  registrarAvisosIniciales,
  reiniciarAvisosVistos,
} from "./componentes/presentacion";

function actorSegunRuta(ruta: string): string {
  if (ruta.startsWith("/burra/conductor")) return "Conductor";
  if (ruta.startsWith("/burra/admin")) return "Transporte";
  return "Estudiante";
}

/**
 * Acciones fijas de la barra superior de La Burra UNI.
 * Hidrata el almacén sin sincronización entre ventanas, monta el único reloj
 * de la simulación y fija el actor de la bitácora según la ruta actual.
 */
export function AccionesBarra() {
  const listo = useAlmacenSincronizado(almacen, { sincronizarVentanas: false });
  const ruta = usePathname() ?? "/burra/estudiante/";

  useRelojBurra();

  useEffect(() => {
    fijarActor(actorSegunRuta(ruta));
  }, [ruta]);

  useEffect(() => {
    if (!listo) return;
    const estado = almacen.getState();
    registrarAvisosIniciales(estado.avisos, estado.siguienteId);
    // Un reinicio puede llegar desde otra ventana (sin pasar por este botón). `siguienteId`
    // solo baja al volver a la semilla: entonces se olvidan los avisos vistos, porque los
    // nuevos reutilizarán los mismos identificadores y, si no, no se anunciarían.
    let previo = estado.siguienteId;
    return almacen.subscribe((actual) => {
      if (actual.siguienteId < previo) {
        reiniciarAvisosVistos(actual.avisos, actual.siguienteId);
      }
      previo = actual.siguienteId;
    });
  }, [listo]);

  const reiniciar = () => {
    acciones.reiniciarDemo();
    const estado = almacen.getState();
    reiniciarAvisosVistos(estado.avisos, estado.siguienteId);
  };

  return (
    <>
      <BotonReiniciarDemo
        alReiniciar={reiniciar}
        className="hidden sm:inline-flex"
      />
      <BotonReiniciarDemo
        compacto
        alReiniciar={reiniciar}
        className="sm:hidden"
      />
    </>
  );
}
