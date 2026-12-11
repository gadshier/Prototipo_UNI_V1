"use client";

import { CheckCircle2, Circle, History } from "lucide-react";
import { CODIGO_RESERVA_DEMO, formatearHora, selectores, useComedor } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Button } from "@/compartido/ui/button";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { cn } from "@/compartido/utilidades/cn";
import { etiquetaEvento } from "./etiquetas";
import { detalleVisible } from "./textoBitacora";

type Props = {
  codigo: string;
  alCambiarCodigo: (codigo: string) => void;
};

type PasoTrazabilidad = {
  clave: string;
  titulo: string;
  completado: boolean;
};

/** Línea de tiempo de la ración: reservada → vencida → liberada → reasignada → entregada. */
export function PanelLineaTiempoRacion({ codigo, alCambiarCodigo }: Props) {
  const codigoNormalizado = codigo.trim().toUpperCase();
  const eventos = useComedor((e) => selectores.lineaDeTiempo(e, codigoNormalizado));
  const bitacora = useComedor((e) => selectores.bitacora(e, 40));

  const sugerencias: string[] = [];
  for (const ev of bitacora) {
    if (
      ev.reservaCodigo &&
      (ev.tipo === "RESERVA_VENCIDA" || ev.tipo === "OFERTA_ACEPTADA") &&
      !sugerencias.includes(ev.reservaCodigo)
    ) {
      sugerencias.push(ev.reservaCodigo);
      if (sugerencias.length >= 4) break;
    }
  }

  // El ejemplo del campo siempre es un código con historia en la bitácora (nunca uno vacío).
  const ejemplo = sugerencias[0] ?? bitacora.find((ev) => ev.reservaCodigo)?.reservaCodigo ?? CODIGO_RESERVA_DEMO;

  const tipos = new Set(eventos.map((ev) => ev.tipo));
  const vencio = tipos.has("RESERVA_VENCIDA");
  const reasignada = tipos.has("OFERTA_ACEPTADA");
  const entregada = tipos.has("ENTREGA_DIGITAL");
  const reservada = tipos.has("RESERVA_CREADA") || vencio || reasignada || entregada;

  const pasos: PasoTrazabilidad[] = [
    { clave: "reservada", titulo: "Reservada", completado: reservada },
    { clave: "vencida", titulo: "Vencida", completado: vencio },
    { clave: "liberada", titulo: "Liberada", completado: vencio },
    { clave: "reasignada", titulo: "Reasignada", completado: reasignada },
    { clave: "entregada", titulo: "Entregada", completado: entregada },
  ];

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-col gap-1">
        <h2 className="titulo-seccion text-subtitulo text-texto">Línea de tiempo de ración</h2>
        <p className="text-nota text-texto-suave">
          Recorrido completo: reservada, vencida, liberada, reasignada y entregada.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="codigo-trazabilidad" className="text-cuerpo-sm font-semibold">
            Código de reserva
          </Label>
          <Input
            id="codigo-trazabilidad"
            value={codigo}
            onChange={(e) => alCambiarCodigo(e.target.value)}
            placeholder={`Ej. ${ejemplo}`}
            className="cifras"
            maxLength={16}
            spellCheck={false}
          />
        </div>
        {codigo && (
          <Button type="button" variant="outline" onClick={() => alCambiarCodigo("")}>
            Limpiar
          </Button>
        )}
      </div>

      {sugerencias.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-nota text-texto-suave">Recientes:</span>
          {sugerencias.map((cod) => (
            <Button
              key={cod}
              type="button"
              variant={codigoNormalizado === cod ? "default" : "outline"}
              onClick={() => alCambiarCodigo(cod)}
              className="cifras"
            >
              {cod}
            </Button>
          ))}
        </div>
      )}

      <ol
        aria-label="Etapas de la ración"
        className="grid grid-cols-2 gap-2 sm:grid-cols-5"
      >
        {pasos.map((paso, indice) => (
          <li
            key={paso.clave}
            className={cn(
              "flex items-center gap-2 rounded-control border px-3 py-2.5 text-nota font-semibold",
              paso.completado
                ? "border-verde-borde bg-verde-suave text-verde-texto"
                : "border-linea bg-hundida text-texto-suave",
            )}
          >
            {paso.completado ? (
              <CheckCircle2 aria-hidden className="size-4 shrink-0" strokeWidth={2} />
            ) : (
              <Circle aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
            )}
            <span className="truncate">
              {indice + 1}. {paso.titulo}
            </span>
          </li>
        ))}
      </ol>

      {!codigoNormalizado ? (
        <EstadoVacio
          icono={<History />}
          titulo="Sin reserva seleccionada"
          descripcion="Simula un vencimiento o elige una reserva de la tabla para seguir su recorrido."
        />
      ) : eventos.length === 0 ? (
        <EstadoVacio
          icono={<History />}
          titulo={`Sin eventos para ${codigoNormalizado}`}
          descripcion="Las reservas iniciales de la semilla aún no tienen hechos registrados hasta que vencen o se entregan."
        />
      ) : (
        <ol className="flex flex-col gap-2 border-t border-linea pt-3">
          {eventos.map((ev, indice) => (
            <li
              key={`${ev.hora}-${ev.tipo}-${indice}`}
              className="flex flex-col gap-0.5 rounded-control bg-fondo px-3 py-2.5 text-cuerpo-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold text-texto">
                  {etiquetaEvento(ev.tipo)}
                  {ev.reservaCodigo && (
                    <span className="cifras ml-2 text-nota font-normal text-texto-suave">
                      ({ev.reservaCodigo})
                    </span>
                  )}
                </p>
                <p className="text-nota text-texto-suave">{detalleVisible(ev.detalle)}</p>
              </div>
              <span className="cifras text-nota font-semibold text-texto-suave">
                {formatearHora(ev.hora)} · {ev.actor}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
