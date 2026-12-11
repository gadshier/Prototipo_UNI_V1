"use client";

import { useState } from "react";
import {
  INTERVALO_MANTENIMIENTO_H,
  almacen,
  selectores,
  useBurra,
  type EstadoMantenimiento,
  type ResultadoChequeoFlota,
} from "@/burra/aplicacion";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { ChipEstado, type TonoEstado } from "@/compartido/componentes/ChipEstado";
import { Indicador } from "@/compartido/componentes/Indicador";
import { useAlmacenSincronizado } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/compartido/ui/table";
import { cn } from "@/compartido/utilidades/cn";
import { ControlesSimulacion } from "../componentes/ControlesSimulacion";
import { colorRutaPorId, formatearHoraSimulada } from "../componentes/presentacion";

const ETIQUETA_MANTENIMIENTO: Record<EstadoMantenimiento, string> = {
  AL_DIA: "Al día",
  VENCE_PRONTO: "Vence pronto",
  VENCIDO: "Vencido",
};

const TONO_MANTENIMIENTO: Record<EstadoMantenimiento, TonoEstado> = {
  AL_DIA: "verde",
  VENCE_PRONTO: "ambar",
  VENCIDO: "rojo",
};

const ETIQUETA_CHEQUEO: Record<ResultadoChequeoFlota, string> = {
  OK: "OK",
  CON_OBSERVACIONES: "Con observaciones",
  BLOQUEADA: "Bloqueada",
};

const TONO_CHEQUEO: Record<ResultadoChequeoFlota, TonoEstado> = {
  OK: "verde",
  CON_OBSERVACIONES: "ambar",
  BLOQUEADA: "rojo",
};

function formatearHoras(h: number): string {
  return `${h.toLocaleString("es-PE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} h`;
}

function formatearConsumo(gal: number): string {
  return `${gal.toLocaleString("es-PE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} gal/h`;
}

/** Pantalla «Flota y mantenimiento» del panel de Transporte (/burra/admin/flota/). */
export function PantallaAdminFlota() {
  const listo = useAlmacenSincronizado(almacen, { sincronizarVentanas: false });
  const resumen = useBurra((e) => selectores.flotaMantenimiento(e));
  const horaReloj = useBurra((e) => selectores.horaReloj(e));
  const [soloAlertas, setSoloAlertas] = useState(false);

  if (!listo) return <CargandoDemo />;

  const filasVisibles = soloAlertas
    ? resumen.filas.filter(
        (f) =>
          f.estadoMantenimiento !== "AL_DIA" ||
          f.ultimoChequeo !== "OK" ||
          f.consumoDesviado,
      )
    : resumen.filas;

  const conObservaciones = resumen.filas.length - resumen.chequeoOk;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="titulo-seccion text-titulo text-acento">
              Flota y mantenimiento
            </h1>
            <span className="rounded-sm border border-ambar-borde bg-ambar-suave px-2 py-0.5 text-nota font-semibold text-ambar-texto">
              Datos de ejemplo
            </span>
          </div>
          <p className="cifras text-cuerpo-sm text-texto-suave">
            Preventivo cada {INTERVALO_MANTENIMIENTO_H} h de horómetro, chequeo previo al viaje y consumo · Reloj simulado {horaReloj}
          </p>
        </div>
        <ControlesSimulacion />
      </header>

      <section
        aria-label="Resumen de flota y mantenimiento"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Indicador
          etiqueta="Unidades registradas"
          valor={resumen.filas.length}
          detalle={`Preventivo cada ${INTERVALO_MANTENIMIENTO_H} h de uso`}
          tono="acento"
          textoSello="Datos de ejemplo"
        />
        <Indicador
          etiqueta="Preventivo vencido / pronto"
          valor={`${resumen.vencidos} / ${resumen.vencePronto}`}
          detalle={
            resumen.vencidos > 0
              ? `${resumen.vencidos} requiere taller · ${resumen.vencePronto} por vencer`
              : `${resumen.vencePronto} próximas al límite`
          }
          tono={
            resumen.vencidos > 0
              ? "rojo"
              : resumen.vencePronto > 0
                ? "ambar"
                : "verde"
          }
          textoSello="Datos de ejemplo"
        />
        <Indicador
          etiqueta="Último chequeo OK"
          valor={`${resumen.chequeoOk} / ${resumen.filas.length}`}
          detalle={
            conObservaciones > 0
              ? `${conObservaciones} con observaciones o bloqueo`
              : "Toda la flota sin observaciones"
          }
          tono={conObservaciones > 0 ? "ambar" : "verde"}
          textoSello="Datos de ejemplo"
        />
        <Indicador
          etiqueta="Consumo promedio"
          valor={formatearConsumo(resumen.promedioConsumoGalHora)}
          detalle={
            resumen.unidadesDesviadas > 0
              ? `${resumen.unidadesDesviadas} unidad con consumo desviado`
              : "Todas dentro del rango esperado"
          }
          tono={resumen.unidadesDesviadas > 0 ? "ambar" : "verde"}
          textoSello="Datos de ejemplo"
        />
      </section>

      <section
        aria-labelledby="titulo-tabla-mantenimiento"
        className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="titulo-tabla-mantenimiento"
              className="titulo-seccion text-subtitulo text-acento"
            >
              Control de unidades
            </h2>
            <p className="text-nota text-texto-suave">
              Datos de ejemplo · El horómetro y la lista de chequeo del turno del conductor se reflejan aquí en vivo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={!soloAlertas ? "default" : "outline"}
              size="sm"
              aria-pressed={!soloAlertas}
              onClick={() => setSoloAlertas(false)}
            >
              Todas ({resumen.filas.length})
            </Button>
            <Button
              type="button"
              variant={soloAlertas ? "default" : "outline"}
              size="sm"
              aria-pressed={soloAlertas}
              onClick={() => setSoloAlertas(true)}
            >
              Solo alertas
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unidad</TableHead>
              <TableHead className="text-right">Horómetro</TableHead>
              <TableHead>Próximo preventivo</TableHead>
              <TableHead>Último chequeo</TableHead>
              <TableHead className="text-right">Consumo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filasVisibles.map((fila) => {
              const color = colorRutaPorId(fila.rutaId);
              const detalleMantenimiento =
                fila.horasParaMantenimiento <= 0
                  ? `Excedido en ${formatearHoras(Math.abs(fila.horasParaMantenimiento))}`
                  : `En ${formatearHoras(fila.horasParaMantenimiento)}`;

              return (
                <TableRow
                  key={fila.busId}
                  data-consumo-desviado={fila.consumoDesviado ? "true" : undefined}
                  className={cn(
                    fila.consumoDesviado && "bg-ambar-suave/40",
                  )}
                >
                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="cifras font-semibold text-texto">
                        Unidad {fila.numeroUnidad}
                        {fila.tipo === "MINIBUS" && (
                          <span className="ml-1.5 text-nota font-normal text-texto-suave">
                            (Minibús)
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5 text-nota text-texto-suave">
                        {color && (
                          <span
                            aria-hidden
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                        )}
                        <span>
                          {fila.nombreRuta} · {fila.conductor}
                        </span>
                      </p>
                    </div>
                  </TableCell>

                  <TableCell className="cifras text-right font-semibold text-texto">
                    {formatearHoras(fila.horometro)}
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <ChipEstado
                        tono={TONO_MANTENIMIENTO[fila.estadoMantenimiento]}
                        texto={ETIQUETA_MANTENIMIENTO[fila.estadoMantenimiento]}
                      />
                      <span className="cifras text-nota text-texto-suave">
                        {fila.proximoMantenimientoH} h · {detalleMantenimiento}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ChipEstado
                          tono={TONO_CHEQUEO[fila.ultimoChequeo]}
                          texto={ETIQUETA_CHEQUEO[fila.ultimoChequeo]}
                        />
                        <span className="cifras text-nota text-texto-suave">
                          {formatearHoraSimulada(fila.horaChequeo)}
                        </span>
                      </div>
                      {fila.chequeoNota && (
                        <p className="max-w-xs text-nota text-texto-suave">
                          {fila.chequeoNota}
                        </p>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={cn(
                          "cifras font-semibold",
                          fila.consumoDesviado
                            ? "text-ambar-texto"
                            : "text-texto",
                        )}
                      >
                        {formatearConsumo(fila.consumoGalHora)}
                      </span>
                      {fila.consumoDesviado ? (
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <ChipEstado tono="ambar" texto="Consumo desviado" />
                          <span className="cifras text-nota font-semibold text-ambar-texto">
                            +{fila.desvioConsumoPct} % vs. promedio
                          </span>
                        </div>
                      ) : (
                        <span className="cifras text-nota text-texto-suave">
                          {fila.desvioConsumoPct >= 0
                            ? `+${fila.desvioConsumoPct} %`
                            : `${fila.desvioConsumoPct} %`}{" "}
                          vs. promedio
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
