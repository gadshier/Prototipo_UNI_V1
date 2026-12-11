"use client";

import { Bell, X } from "lucide-react";
import type { Aviso } from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { Button } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";
import {
  ETIQUETA_PRIORIDAD_AVISO,
  TONO_PRIORIDAD_AVISO,
  formatearHoraSimulada,
} from "./presentacion";

type PropsCampana = {
  cantidad: number;
  hayUrgente: boolean;
  /** Hay avisos nuevos sin atender (el contador se resalta). */
  hayNuevos: boolean;
  alAbrir: () => void;
};

/** Campana arriba a la derecha con el contador de avisos de la ruta; abre la lista. */
export function CampanaAvisos({ cantidad, hayUrgente, hayNuevos, alAbrir }: PropsCampana) {
  const etiqueta = `Avisos de la ruta: ${cantidad}${hayUrgente ? ", hay avisos urgentes" : ""}${hayNuevos ? ", tienes avisos nuevos" : ""}`;
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={alAbrir}
      aria-label={etiqueta}
      data-contador-avisos={cantidad}
      className="relative size-11 shrink-0 bg-superficie"
    >
      <Bell aria-hidden className="size-5" strokeWidth={1.75} />
      {cantidad > 0 && (
        <span
          aria-hidden
          className={cn(
            "cifras absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-superficie px-1 text-nota font-bold leading-none",
            hayUrgente
              ? "bg-rojo text-sobre-acento"
              : hayNuevos
                ? "bg-acento text-sobre-acento"
                : "bg-hundida text-texto",
          )}
        >
          {cantidad}
        </span>
      )}
    </Button>
  );
}

type PropsAvisosNuevos = {
  avisos: Aviso[];
  alCerrar: (id: string) => void;
  alVerTodos: () => void;
};

const BORDE_NUEVO: Record<Aviso["prioridad"], string> = {
  URGENTE: "border-rojo-borde bg-rojo-suave",
  ADVERTENCIA: "border-ambar-borde bg-ambar-suave",
  INFORMATIVA: "border-linea-fuerte bg-superficie",
};

/**
 * Notificación de avisos nuevos bajo la cabecera: queda a la vista hasta que el
 * estudiante la cierra o abre la lista. Ocupa su propio lugar (no flota sobre el
 * mapa ni sobre la cabecera). La región se mantiene montada para que el lector de
 * pantalla anuncie cada aviso que entra.
 */
export function AvisosNuevos({ avisos, alCerrar, alVerTodos }: PropsAvisosNuevos) {
  const visibles = avisos.slice(0, 2);
  const restantes = avisos.length - visibles.length;
  return (
    <section
      aria-label="Avisos nuevos"
      aria-live="polite"
      className={avisos.length === 0 ? "sr-only" : "space-y-2"}
    >
      {visibles.map((aviso) => (
        <article
          key={aviso.id}
          data-aviso-nuevo={aviso.id}
          className={cn(
            "flex items-start gap-3 rounded-tarjeta border p-3 shadow-2",
            BORDE_NUEVO[aviso.prioridad],
          )}
        >
          <Bell
            aria-hidden
            className={cn(
              "mt-0.5 size-5 shrink-0",
              aviso.prioridad === "URGENTE" ? "text-rojo-texto" : "text-acento",
            )}
            strokeWidth={1.75}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-nota font-semibold text-texto-suave">
              Aviso recibido (simulación) ·{" "}
              <span className="cifras">{formatearHoraSimulada(aviso.hora)}</span>
            </p>
            <p className="text-cuerpo-sm font-semibold text-texto">{aviso.titulo}</p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <ChipEstado
                tono={TONO_PRIORIDAD_AVISO[aviso.prioridad]}
                texto={ETIQUETA_PRIORIDAD_AVISO[aviso.prioridad]}
              />
              <Button
                type="button"
                variant="link"
                className="h-auto px-0 py-1 text-cuerpo-sm"
                onClick={alVerTodos}
              >
                Ver avisos
              </Button>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mt-1 -mr-1 shrink-0"
            aria-label={`Cerrar aviso: ${aviso.titulo}`}
            onClick={() => alCerrar(aviso.id)}
          >
            <X aria-hidden className="size-4" strokeWidth={1.75} />
          </Button>
        </article>
      ))}
      {restantes > 0 && (
        <p className="text-nota text-texto-suave">
          y {restantes} {restantes === 1 ? "aviso nuevo más" : "avisos nuevos más"} en la lista
        </p>
      )}
    </section>
  );
}
