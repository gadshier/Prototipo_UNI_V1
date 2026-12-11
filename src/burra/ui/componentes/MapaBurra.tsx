"use client";

import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import type { BusEnMapa, Paradero, Ruta } from "@/burra/aplicacion";
import { cn } from "@/compartido/utilidades/cn";

export type PropsMapaBurra = {
  rutas: Ruta[];
  rutaActivaId?: string | null;
  buses: BusEnMapa[];
  paraderoSeleccionadoId?: string | null;
  busProximoId?: string | null;
  busSeleccionadoId?: string | null;
  alSeleccionarBus?: (busId: string | null) => void;
  alSeleccionarParadero?: (paraderoId: string) => void;
  /** Rutas con una cancelación abierta: se pintan en rojo con el rótulo «Ruta cancelada». */
  rutasCanceladasIds?: string[];
  /** Tiempos estimados por paradero de la unidad elegida (para su ventana en el mapa). */
  etasBusSeleccionado?: { paradero: Paradero; segundos: number | null }[];
  claveEncuadreCompleto?: number;
  claveRedimensionar?: number;
  modo: "estudiante" | "flota";
  alturaClase?: string;
  etiquetaAria: string;
};

function MapaCargando() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-2 rounded-tarjeta border border-linea bg-hundida px-4 text-center text-cuerpo-sm text-texto-suave"
    >
      <MapPin aria-hidden className="size-5 text-acento" strokeWidth={1.75} />
      <span>Preparando mapa de rutas…</span>
    </div>
  );
}

const MapaLeafletDinamico = dynamic(() => import("./MapaLeaflet"), {
  ssr: false,
  loading: () => <MapaCargando />,
});

/** Envoltorio SSR-safe del mapa reutilizable de La Burra UNI. */
export function MapaBurra(props: PropsMapaBurra) {
  return (
    <div className={cn("w-full", props.alturaClase)}>
      <MapaLeafletDinamico {...props} />
    </div>
  );
}
