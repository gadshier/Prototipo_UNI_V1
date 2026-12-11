"use client";

import { FastForward, Pause, Play } from "lucide-react";
import { acciones, useBurra } from "@/burra/aplicacion";
import { Button } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";
import { esVelocidadRapida } from "./presentacion";

type Props = {
  className?: string;
};

/** Controles compartidos de reproducción (Reproducir/Pausar y Normal/Rápido). */
export function ControlesSimulacion({ className }: Props) {
  const reproduciendo = useBurra((e) => e.reproduciendo);
  const factorReloj = useBurra((e) => e.factorReloj);
  const rapido = esVelocidadRapida(factorReloj);

  return (
    <div
      role="group"
      aria-label="Controles de simulación"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      <Button
        type="button"
        variant={reproduciendo ? "outline" : "default"}
        onClick={() => {
          if (reproduciendo) {
            acciones.pausar();
          } else {
            acciones.reproducir();
          }
        }}
        className="shrink-0"
      >
        {reproduciendo ? (
          <>
            <Pause aria-hidden className="size-4" strokeWidth={1.75} />
            Pausar
          </>
        ) : (
          <>
            <Play aria-hidden className="size-4" strokeWidth={1.75} />
            Reproducir
          </>
        )}
      </Button>

      <div
        role="group"
        aria-label="Velocidad de simulación"
        className="inline-flex items-center rounded-control border border-linea-fuerte bg-hundida p-0.5"
      >
        <button
          type="button"
          aria-pressed={!rapido}
          onClick={() => acciones.cambiarFactor("NORMAL")}
          className={cn(
            "inline-flex min-h-11 items-center rounded-[calc(var(--radio-control)-4px)] px-3 text-cuerpo-sm font-semibold transition-colors duration-150",
            !rapido
              ? "bg-superficie text-acento-fuerte shadow-1"
              : "text-texto-suave hover:text-texto",
          )}
        >
          Normal
        </button>
        <button
          type="button"
          aria-pressed={rapido}
          onClick={() => acciones.cambiarFactor("RAPIDO")}
          className={cn(
            "inline-flex min-h-11 items-center gap-1 rounded-[calc(var(--radio-control)-4px)] px-3 text-cuerpo-sm font-semibold transition-colors duration-150",
            rapido
              ? "bg-superficie text-acento-fuerte shadow-1"
              : "text-texto-suave hover:text-texto",
          )}
        >
          <FastForward aria-hidden className="size-3.5" strokeWidth={2} />
          Rápido
        </button>
      </div>
    </div>
  );
}
