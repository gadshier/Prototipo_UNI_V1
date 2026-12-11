"use client";

import type { Contadores, Servicio } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { infoEstadoServicio, tituloServicio } from "./etiquetas";

export type FilaAnaliticaServicio = {
  servicio: Servicio;
  contadores: Contadores;
  estadoMostrado: "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO";
  porcentajeUso: number;
};

type Props = {
  filas: FilaAnaliticaServicio[];
};

/** Tabla de preparadas, entregadas y sobrantes por día y servicio. */
export function TablaAnaliticaServicios({ filas }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="titulo-seccion text-subtitulo text-texto">Preparadas y sobrantes</h2>
        <span className="text-nota text-texto-suave">Cifras calculadas desde los registros de demostración</span>
      </div>

      {filas.length === 0 ? (
        <EstadoVacio
          titulo="Sin servicios para mostrar"
          descripcion="No hay datos para el periodo seleccionado."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Servicio</TableHead>
              <TableHead className="hidden md:table-cell">Estado</TableHead>
              <TableHead className="hidden text-right md:table-cell">Preparadas</TableHead>
              <TableHead className="text-right">Entregadas</TableHead>
              <TableHead className="hidden text-right md:table-cell">Retenidas</TableHead>
              <TableHead className="text-right">Sobrantes</TableHead>
              <TableHead className="hidden text-right md:table-cell">No recogidas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map(({ servicio, contadores, estadoMostrado, porcentajeUso }) => {
              const chip = infoEstadoServicio(estadoMostrado);
              return (
                <TableRow key={servicio.id}>
                  <TableCell className="whitespace-normal">
                    <p className="font-semibold text-texto">{tituloServicio(servicio)}</p>
                    <p className="cifras text-nota text-texto-suave md:hidden">
                      Preparadas {contadores.capacidad} · Retenidas {contadores.retenidas} · No recogidas{" "}
                      {contadores.noShow}
                    </p>
                    <span className="mt-1.5 block md:hidden">
                      <ChipEstado tono={chip.tono} texto={chip.texto} />
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <ChipEstado tono={chip.tono} texto={chip.texto} />
                  </TableCell>
                  <TableCell className="cifras hidden text-right md:table-cell">{contadores.capacidad}</TableCell>
                  <TableCell className="cifras text-right font-semibold text-texto">
                    {contadores.entregadas}
                    <span className="block text-nota font-normal text-texto-suave md:inline md:pl-1">({porcentajeUso}%)</span>
                  </TableCell>
                  <TableCell className="cifras hidden text-right md:table-cell">{contadores.retenidas}</TableCell>
                  <TableCell className="cifras text-right font-semibold text-acento">
                    {contadores.disponibles}
                  </TableCell>
                  <TableCell className="cifras hidden text-right md:table-cell">{contadores.noShow}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
