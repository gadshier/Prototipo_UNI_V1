"use client";

import { MapPin, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  RESPUESTAS_RAPIDAS_CONDUCTOR,
  acciones,
  selectores,
  useBurra,
  type RespuestaRapidaConductor,
} from "@/burra/aplicacion";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  busId: string;
  rutaId: string;
  deshabilitado?: boolean;
};

/** Bloque «Paraderos» en la cabina del conductor con resumen de espera y respuestas de un toque. */
export function BloqueParaderosConductor({
  busId,
  rutaId,
  deshabilitado = false,
}: Props) {
  const paraderos = useBurra((e) => selectores.paraderosConAvisos(e, rutaId));
  const [paraderoElegido, setParaderoElegido] = useState<string | null>(null);

  const visibles = paraderos.filter(
    (p) => p.esperando > 0 || p.llegando > 0 || p.incluyeEstudiante !== null,
  );
  const lista = visibles.length > 0 ? visibles : paraderos;

  const paraderoConEstudiante = lista.find((p) => p.incluyeEstudiante !== null);
  const paraderoPorDefecto =
    paraderoConEstudiante?.paraderoId ??
    lista.find((p) => p.paraderoId === "sjl-6")?.paraderoId ??
    lista[0]?.paraderoId ??
    null;

  const paraderoObjetivoId =
    paraderoElegido && lista.some((p) => p.paraderoId === paraderoElegido)
      ? paraderoElegido
      : paraderoPorDefecto;

  const paraderoObjetivo = lista.find((p) => p.paraderoId === paraderoObjetivoId);

  const { ejecutar: enviarRespuesta, ocupado } = useAccionUnica(
    (respuesta: RespuestaRapidaConductor, etiqueta: string) => {
      const res = acciones.enviarRespuestaParadero(
        busId,
        respuesta,
        paraderoObjetivoId,
      );
      if (!res.ok) {
        toast.error(res.mensaje, { id: "respuesta-paradero" });
        return;
      }
      toast.success(`Aviso enviado: ${etiqueta}`, {
        id: "respuesta-paradero",
        description: paraderoObjetivo
          ? `Visible en la campana del estudiante (${paraderoObjetivo.nombre})`
          : "Visible en la campana del estudiante",
      });
    },
  );

  return (
    <section
      aria-labelledby="titulo-paraderos-conductor"
      className="space-y-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="titulo-paraderos-conductor"
          className="titulo-seccion text-subtitulo text-acento"
        >
          Paraderos
        </h2>
        <span className="text-nota text-texto-suave">
          Datos de ejemplo + aviso de sesión
        </span>
      </div>

      <ul className="max-h-52 divide-y divide-linea overflow-y-auto overscroll-contain rounded-control border border-linea bg-fondo">
        {lista.map((p) => {
          const seleccionado = p.paraderoId === paraderoObjetivoId;
          return (
            <li key={p.paraderoId}>
              <button
                type="button"
                aria-pressed={seleccionado}
                onClick={() => setParaderoElegido(p.paraderoId)}
                className={cn(
                  "flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-nota transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-acento",
                  seleccionado
                    ? "bg-acento-suave text-acento-fuerte"
                    : "text-texto hover:bg-hundida",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MapPin
                    aria-hidden
                    className="size-4 shrink-0 text-texto-suave"
                    strokeWidth={1.75}
                  />
                  <span className="cifras min-w-0 leading-snug">
                    <strong className="font-semibold">{p.nombre}</strong> ·{" "}
                    {p.esperando} esperando · {p.llegando} llegando
                  </span>
                </span>
                {p.incluyeEstudiante && (
                  <span className="shrink-0 rounded-sm border border-acento-borde bg-superficie px-1.5 py-0.5 text-nota font-semibold text-acento-fuerte">
                    +1 sesión
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="space-y-2 border-t border-linea pt-3">
        <p className="text-nota font-semibold text-texto">
          Respuesta rápida{paraderoObjetivo ? ` · ${paraderoObjetivo.nombre}` : ""}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {RESPUESTAS_RAPIDAS_CONDUCTOR.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="outline"
              disabled={deshabilitado || ocupado}
              onClick={() => enviarRespuesta(item.id, item.etiqueta)}
              className="h-auto min-h-11 flex-col gap-1 px-2 py-2 text-nota leading-tight whitespace-normal"
            >
              <Send aria-hidden className="size-3.5" strokeWidth={1.75} />
              <span>{item.etiqueta}</span>
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
