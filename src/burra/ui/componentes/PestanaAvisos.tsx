"use client";

import { BellOff } from "lucide-react";
import type { Aviso, BusEnMapa, Incidencia } from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { cn } from "@/compartido/utilidades/cn";
import {
  ETIQUETA_ESTADO_INCIDENCIA,
  ETIQUETA_PRIORIDAD_AVISO,
  TONO_ESTADO_INCIDENCIA,
  TONO_PRIORIDAD_AVISO,
  formatearHoraSimulada,
  nombreRutaPorId,
} from "./presentacion";

type Props = {
  avisos: Aviso[];
  incidencias: Incidencia[];
  flota: BusEnMapa[];
};

const BORDE_POR_PRIORIDAD: Record<Aviso["prioridad"], string> = {
  URGENTE: "border-rojo-borde bg-rojo-suave/30",
  ADVERTENCIA: "border-ambar-borde bg-ambar-suave/30",
  INFORMATIVA: "border-linea bg-superficie",
};

/** Pestaña Avisos del estudiante: tarjetas por prioridad y estado de incidencia. */
export function PestanaAvisos({ avisos, incidencias, flota }: Props) {
  if (avisos.length === 0) {
    return (
      <EstadoVacio
        icono={<BellOff aria-hidden strokeWidth={1.75} />}
        titulo="Sin avisos para esta ruta"
        descripcion="Cuando Transporte publique una novedad o ocurra una incidencia, aparecerá aquí al instante."
      />
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-nota text-texto-suave">
        Avisos locales de demostración; no se envían notificaciones reales al
        teléfono.
      </p>

      <ul className="space-y-3">
        {avisos.map((aviso) => {
          const incidenciaAsociada = aviso.incidenciaId
            ? incidencias.find((i) => i.id === aviso.incidenciaId)
            : undefined;
          const busReemplazo = incidenciaAsociada?.busReemplazoId
            ? flota.find((b) => b.id === incidenciaAsociada.busReemplazoId)
            : undefined;

          return (
            <li
              key={aviso.id}
              className={cn(
                "space-y-2.5 rounded-tarjeta border p-4 shadow-1",
                BORDE_POR_PRIORIDAD[aviso.prioridad],
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ChipEstado
                  tono={TONO_PRIORIDAD_AVISO[aviso.prioridad]}
                  texto={ETIQUETA_PRIORIDAD_AVISO[aviso.prioridad]}
                />
                <span className="cifras text-nota text-texto-suave">
                  {formatearHoraSimulada(aviso.hora)} (simulado)
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-cuerpo font-semibold text-texto">
                  {aviso.titulo}
                </h3>
                <p className="text-cuerpo-sm text-texto-suave">{aviso.texto}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-linea/80 pt-2.5 text-nota text-texto-suave">
                <span>Ruta: {nombreRutaPorId(aviso.rutaId)}</span>
                {incidenciaAsociada && (
                  <ChipEstado
                    tono={TONO_ESTADO_INCIDENCIA[incidenciaAsociada.estado]}
                    texto={`Incidencia: ${ETIQUETA_ESTADO_INCIDENCIA[incidenciaAsociada.estado]}`}
                  />
                )}
                {busReemplazo && (
                  <span className="font-semibold text-acento-fuerte">
                    Reemplazo: Unidad {busReemplazo.numeroUnidad}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
