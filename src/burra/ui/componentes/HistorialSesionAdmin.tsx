"use client";

import { History } from "lucide-react";
import { selectores, useBurra } from "@/burra/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Badge } from "@/compartido/ui/badge";
import { formatearHoraConSegundos } from "./presentacion";

/** Historial cronológico de cambios de la sesión (ESPEC §7.5). */
export function HistorialSesionAdmin() {
  const eventos = useBurra((e) => selectores.historial(e, 25));

  return (
    <section
      aria-labelledby="titulo-historial-sesion"
      className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="space-y-1">
        <h2
          id="titulo-historial-sesion"
          className="titulo-seccion text-subtitulo text-acento"
        >
          Historial de sesión
        </h2>
        <p className="text-nota text-texto-suave">
          Registro de acciones realizadas por los distintos roles durante la
          demostración.
        </p>
      </div>

      {eventos.length === 0 ? (
        <EstadoVacio
          icono={<History aria-hidden strokeWidth={1.75} />}
          titulo="Sin eventos registrados"
          descripcion="Los reportes, avisos y resoluciones de la sesión aparecerán aquí."
        />
      ) : (
        <ol className="max-h-[340px] divide-y divide-linea overflow-y-auto overscroll-contain rounded-control border border-linea bg-fondo">
          {eventos.map((ev, indice) => (
            <li
              key={`${ev.hora}-${ev.accion}-${indice}`}
              className="space-y-1 px-3.5 py-3 text-cuerpo-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-texto">{ev.accion}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{ev.actor}</Badge>
                  <span className="cifras text-nota text-texto-suave">
                    {formatearHoraConSegundos(ev.hora)}
                  </span>
                </div>
              </div>
              <p className="text-nota text-texto-suave">{ev.detalle}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
