"use client";

import { ExternalLink } from "lucide-react";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useHidratado } from "@/compartido/estado/useHidratado";
import { buttonVariants } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";
import { TRAMITES_MUESTRA, formatearFechaRelativa } from "./datos";

type Props = {
  urlOficial: string;
};

/**
 * Vista de muestra de Mesa de Partes Virtual (SGDUNI).
 * Calcula las fechas recientes respecto al día actual tras hidratar para evitar desfases.
 */
export function VistaMuestraMesaDePartes({ urlOficial }: Props) {
  const hidratado = useHidratado();
  const hoy = hidratado ? new Date() : null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-nota font-semibold text-texto-suave">Trámites recientes · datos de ejemplo</p>

      <ul
        aria-label="Trámites de muestra"
        className="divide-y divide-linea rounded-control border border-linea bg-superficie"
      >
        {TRAMITES_MUESTRA.map((tramite) => (
          <li
            key={tramite.numero}
            className="flex flex-col gap-2 px-4 py-3.5 md:flex-row md:items-center md:justify-between md:gap-4"
          >
            <div className="flex flex-col gap-0.5">
              <p className="cifras font-mono text-nota text-texto-suave">{tramite.numero}</p>
              <p className="text-cuerpo font-semibold text-texto">{tramite.asunto}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
              <span className="cifras text-nota text-texto-suave">
                {hoy ? formatearFechaRelativa(hoy, tramite.diasAtras) : "Últimos días"}
              </span>
              <ChipEstado tono={tramite.tono} texto={tramite.estado} />
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-col border-t border-linea pt-4 sm:flex-row sm:justify-end">
        <a
          href={urlOficial}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "outline", size: "default" }), "w-full sm:w-auto")}
        >
          Nuevo trámite
          <ExternalLink aria-hidden className="size-4" strokeWidth={1.75} />
        </a>
      </div>
    </div>
  );
}
