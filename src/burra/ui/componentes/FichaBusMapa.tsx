"use client";

import { X } from "lucide-react";
import type { BusEnMapa } from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { Button } from "@/compartido/ui/button";
import {
  ETIQUETA_ESTADO_BUS,
  TONO_ESTADO_BUS,
  formatearUltimaSenal,
} from "./presentacion";

type Props = {
  bus: BusEnMapa;
  alCerrar: () => void;
};

/** Ficha breve al tocar una unidad en el mapa. */
export function FichaBusMapa({ bus, alCerrar }: Props) {
  const estadoTexto = ETIQUETA_ESTADO_BUS[bus.estadoMostrado];
  const ultimaSenal = formatearUltimaSenal(bus.segundosDesdeSenal);
  const tipoTexto = bus.tipo === "MINIBUS" ? "Minibús" : "Bus";

  return (
    <div
      role="region"
      aria-label={`Detalle de Unidad ${bus.numeroUnidad}`}
      className="flex items-start justify-between gap-3 rounded-tarjeta border border-linea bg-superficie p-4 shadow-2"
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="cifras text-cuerpo-sm font-semibold text-texto">
            Unidad {bus.numeroUnidad} · {estadoTexto} · Última señal:{" "}
            {ultimaSenal}
          </p>
          <ChipEstado
            tono={TONO_ESTADO_BUS[bus.estadoMostrado]}
            texto={estadoTexto}
          />
        </div>
        <p className="text-nota text-texto-suave">
          {tipoTexto} · {bus.nombreRuta}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Cerrar ficha de unidad"
        onClick={alCerrar}
      >
        <X aria-hidden className="size-4" strokeWidth={1.75} />
      </Button>
    </div>
  );
}
