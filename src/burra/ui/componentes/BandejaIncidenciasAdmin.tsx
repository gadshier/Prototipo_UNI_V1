"use client";

import { CheckCircle2, ClipboardList, Wrench } from "lucide-react";
import { useState } from "react";
import {
  selectores,
  useBurra,
  type BusEnMapa,
  type Incidencia,
} from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Button } from "@/compartido/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/compartido/ui/tabs";
import { DialogoGestionIncidencia } from "./DialogoGestionIncidencia";
import {
  ETIQUETA_ESTADO_INCIDENCIA,
  ETIQUETA_TIPO_INCIDENCIA,
  TONO_ESTADO_INCIDENCIA,
  formatearHoraSimulada,
  nombreRutaPorId,
} from "./presentacion";

type Props = {
  flota: BusEnMapa[];
};

function TarjetaIncidencia({
  incidencia,
  flota,
  alGestionar,
}: {
  incidencia: Incidencia;
  flota: BusEnMapa[];
  alGestionar?: (id: string) => void;
}) {
  const busAfectado = incidencia.busId
    ? flota.find((b) => b.id === incidencia.busId)
    : undefined;
  const busReemplazo = incidencia.busReemplazoId
    ? flota.find((b) => b.id === incidencia.busReemplazoId)
    : undefined;

  return (
    <li className="flex flex-col justify-between gap-3 rounded-tarjeta border border-linea bg-fondo p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <ChipEstado
            tono={TONO_ESTADO_INCIDENCIA[incidencia.estado]}
            texto={ETIQUETA_ESTADO_INCIDENCIA[incidencia.estado]}
          />
          <span
            className={
              incidencia.prioridad === "URGENTE"
                ? "text-nota font-semibold text-rojo-texto"
                : "text-nota text-texto-suave"
            }
          >
            Prioridad {incidencia.prioridad === "URGENTE" ? "urgente" : "normal"}
          </span>
          <span className="text-cuerpo-sm font-semibold text-texto">
            {ETIQUETA_TIPO_INCIDENCIA[incidencia.tipo]} ·{" "}
            {nombreRutaPorId(incidencia.rutaId)}
            {busAfectado ? ` · Unidad ${busAfectado.numeroUnidad}` : ""}
          </span>
        </div>

        <p className="text-cuerpo-sm text-texto-suave">
          {incidencia.descripcion}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-nota text-texto-suave">
          <span className="cifras">
            Registrada: {formatearHoraSimulada(incidencia.creadaEn)} (simulado)
          </span>
          {incidencia.resueltaEn !== undefined && (
            <span className="cifras">
              Resuelta: {formatearHoraSimulada(incidencia.resueltaEn)} (simulado)
            </span>
          )}
          {busReemplazo && (
            <span className="font-semibold text-acento-fuerte">
              Reemplazo: Unidad {busReemplazo.numeroUnidad}
            </span>
          )}
        </div>
      </div>

      {alGestionar && incidencia.estado !== "RESUELTA" && (
        <Button
          type="button"
          variant="default"
          onClick={() => alGestionar(incidencia.id)}
          className="shrink-0"
        >
          <Wrench aria-hidden className="size-4" strokeWidth={1.75} />
          Gestionar incidencia
        </Button>
      )}
    </li>
  );
}

/** Bandeja de incidencias abiertas y cerradas del Centro de control (ESPEC §7.5). */
export function BandejaIncidenciasAdmin({ flota }: Props) {
  const abiertas = useBurra((e) => selectores.incidencias(e, "ABIERTAS"));
  const cerradas = useBurra((e) => selectores.incidencias(e, "CERRADAS"));
  const todas = useBurra((e) => selectores.incidencias(e, "TODAS"));

  const [incidenciaActivaId, setIncidenciaActivaId] = useState<string | null>(
    null,
  );

  const incidenciaActiva = incidenciaActivaId
    ? (todas.find((i) => i.id === incidenciaActivaId) ?? null)
    : null;
  // Si la incidencia desaparece (p. ej. «Reiniciar demo»), se olvida su id para que el
  // diálogo no se reabra solo cuando una incidencia nueva reutilice ese mismo id.
  if (incidenciaActivaId && !incidenciaActiva) {
    setIncidenciaActivaId(null);
  }

  return (
    <section
      aria-labelledby="titulo-bandeja-incidencias"
      className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="space-y-1">
        <h2
          id="titulo-bandeja-incidencias"
          className="titulo-seccion text-subtitulo text-acento"
        >
          Bandeja de incidencias
        </h2>
        <p className="text-nota text-texto-suave">
          Revisa fallas, retrasos, desvíos y cancelaciones, asigna reemplazos y
          marca cada caso como resuelto.
        </p>
      </div>

      <Tabs defaultValue="abiertas" className="gap-4">
        <TabsList>
          <TabsTrigger value="abiertas" className="gap-1.5">
            Abiertas
            <span className="cifras rounded-sm bg-hundida px-1.5 py-0.5 text-nota leading-none font-semibold text-texto">
              {abiertas.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="cerradas" className="gap-1.5">
            Cerradas
            <span className="cifras rounded-sm bg-hundida px-1.5 py-0.5 text-nota leading-none font-semibold text-texto-suave">
              {cerradas.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="abiertas">
          {abiertas.length === 0 ? (
            <EstadoVacio
              icono={<CheckCircle2 aria-hidden strokeWidth={1.75} />}
              titulo="No hay incidencias abiertas"
              descripcion="Usa el panel de simulación o reporta una falla desde Conductor para probar el flujo."
            />
          ) : (
            <ul className="space-y-3">
              {abiertas.map((inc) => (
                <TarjetaIncidencia
                  key={inc.id}
                  incidencia={inc}
                  flota={flota}
                  alGestionar={setIncidenciaActivaId}
                />
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="cerradas">
          {cerradas.length === 0 ? (
            <EstadoVacio
              icono={<ClipboardList aria-hidden strokeWidth={1.75} />}
              titulo="Sin incidencias cerradas"
              descripcion="Las incidencias resueltas aparecerán aquí con su hora de cierre."
            />
          ) : (
            <ul className="space-y-3">
              {cerradas.map((inc) => (
                <TarjetaIncidencia
                  key={inc.id}
                  incidencia={inc}
                  flota={flota}
                />
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <DialogoGestionIncidencia
        incidencia={incidenciaActiva}
        flota={flota}
        alCerrar={() => setIncidenciaActivaId(null)}
      />
    </section>
  );
}
