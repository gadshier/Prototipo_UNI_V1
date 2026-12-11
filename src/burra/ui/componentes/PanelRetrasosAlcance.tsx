"use client";

import { CheckCircle2, Clock } from "lucide-react";
import type { Bus, BusEnMapa } from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";

type Props = {
  unidadesRetrasadas: BusEnMapa[];
  reemplazosDisponibles: Bus[];
};

function plural(n: number, singular: string, pluralForma: string): string {
  return n === 1 ? singular : pluralForma;
}

function minutosDemora(retrasoSegundos: number): number {
  const limpios = Number.isFinite(retrasoSegundos)
    ? Math.max(0, retrasoSegundos)
    : 0;
  return Math.max(1, Math.ceil(limpios / 60));
}

/** Detalle en vivo de retrasos activos, reemplazos disponibles y alcance de los datos. */
export function PanelRetrasosAlcance({
  unidadesRetrasadas,
  reemplazosDisponibles,
}: Props) {
  return (
    <section
      aria-labelledby="titulo-retrasos-alcance"
      className="flex min-w-0 flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h2
            id="titulo-retrasos-alcance"
            className="titulo-seccion text-subtitulo text-acento"
          >
            Retrasos y respaldo
          </h2>
          <p className="text-nota text-texto-suave">
            Demoras en curso y unidades listas para reemplazo
          </p>
        </div>
        <span className="shrink-0 rounded-sm border border-dashed border-linea-fuerte px-1.5 py-0.5 text-nota leading-none text-texto-suave">
          Indicadores simulados
        </span>
      </div>

      {unidadesRetrasadas.length === 0 ? (
        <div className="flex items-start gap-3 rounded-control border border-linea bg-fondo p-4">
          <CheckCircle2
            aria-hidden
            className="mt-0.5 size-5 shrink-0 text-verde-texto"
            strokeWidth={1.75}
          />
          <div className="min-w-0 space-y-0.5">
            <p className="text-cuerpo-sm font-semibold text-texto">
              Sin retrasos activos
            </p>
            <p className="text-nota text-texto-suave">
              Ninguna unidad en ruta registra demora simulada en este momento.
            </p>
          </div>
        </div>
      ) : (
        <ul aria-label="Unidades con retraso activo" className="space-y-2.5">
          {unidadesRetrasadas.map((bus) => {
            const minutos = minutosDemora(bus.retrasoRestante);
            return (
              <li
                key={bus.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-ambar-borde bg-ambar-suave/50 p-3.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="cifras text-cuerpo-sm font-semibold text-texto">
                    Unidad {bus.numeroUnidad} · {bus.nombreRuta}
                  </p>
                  <p className="cifras inline-flex items-center gap-1.5 text-nota text-ambar-texto">
                    <Clock aria-hidden className="size-3.5" strokeWidth={1.75} />
                    {minutos} min de demora restante
                  </p>
                </div>
                <ChipEstado tono="ambar" texto="Retrasada" />
              </li>
            );
          })}
        </ul>
      )}

      <div className="space-y-1.5 border-t border-linea pt-4">
        <p className="text-cuerpo-sm font-semibold text-texto">
          Respaldo disponible
        </p>
        {reemplazosDisponibles.length === 0 ? (
          <p className="text-nota text-texto-suave">
            No hay unidades disponibles para asignar como reemplazo.
          </p>
        ) : (
          <p className="cifras text-nota text-texto-suave">
            {reemplazosDisponibles.length}{" "}
            {plural(
              reemplazosDisponibles.length,
              "unidad disponible",
              "unidades disponibles",
            )}
            :{" "}
            {reemplazosDisponibles
              .map((bus) => `Unidad ${bus.numeroUnidad}`)
              .join(", ")}
            .
          </p>
        )}
      </div>

      <div className="space-y-1.5 border-t border-linea pt-4">
        <p className="text-cuerpo-sm font-semibold text-texto">
          Alcance de esta vista
        </p>
        <p className="text-nota text-texto-suave">
          Las cifras y gráficos provienen únicamente del estado en vivo de la
          jornada simulada. Las series semanales, los viajes desagregados por
          ruta y la puntualidad histórica no se calculan en esta demostración.
        </p>
      </div>
    </section>
  );
}
