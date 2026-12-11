"use client";

import { formatearHora, selectores, useComedor, type Servicio } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Button } from "@/compartido/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { infoEstadoServicio, tituloServicio } from "./etiquetas";

type PropsFila = {
  servicio: Servicio;
  alEditar: (id: string) => void;
};

function FilaServicioCupos({ servicio, alEditar }: PropsFila) {
  const contadores = useComedor((e) => selectores.contadores(e, servicio.id));
  const estadoMostrado = useComedor((e) => selectores.estadoMostrado(e, servicio.id));
  const chip = infoEstadoServicio(estadoMostrado);

  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <p className="font-semibold text-texto">{tituloServicio(servicio)}</p>
        <p className="cifras text-nota text-texto-suave">
          Atención {formatearHora(servicio.horaServicio)} · Reservas {servicio.abreReservas}–{servicio.cierraReservas}
        </p>
        <p className="cifras mt-1 text-nota text-texto-suave md:hidden">
          Capacidad {contadores.capacidad} · Retenidas {contadores.retenidas} · Entregadas {contadores.entregadas}
        </p>
        <span className="mt-1.5 block md:hidden">
          <ChipEstado tono={chip.tono} texto={chip.texto} />
        </span>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <ChipEstado tono={chip.tono} texto={chip.texto} />
      </TableCell>
      <TableCell className="cifras hidden text-right md:table-cell">{contadores.planificadas}</TableCell>
      <TableCell className="cifras hidden text-right font-semibold md:table-cell">{contadores.capacidad}</TableCell>
      <TableCell className="cifras hidden text-right md:table-cell">{contadores.retenidas}</TableCell>
      <TableCell className="cifras hidden text-right md:table-cell">{contadores.entregadas}</TableCell>
      <TableCell className="cifras text-right font-semibold text-acento">{contadores.disponibles}</TableCell>
      <TableCell className="text-right">
        {/* Abre la ventana de edición; no queda ningún estado «Editando» en la tabla al cerrarla. */}
        <Button
          type="button"
          variant="outline"
          onClick={() => alEditar(servicio.id)}
          aria-haspopup="dialog"
          aria-label={`Editar ${tituloServicio(servicio).toLowerCase()}`}
          data-editar-servicio={servicio.id}
          className="min-w-24"
        >
          Editar
        </Button>
      </TableCell>
    </TableRow>
  );
}

type Props = {
  servicios: Servicio[];
  /** Abre la ventana de edición del servicio. */
  alEditar: (id: string) => void;
};

/** Tabla comparativa de los servicios del día seleccionado. */
export function TablaServiciosCupos({ servicios, alEditar }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="titulo-seccion text-subtitulo text-texto">Servicios del día</h2>
        <span className="text-nota text-texto-suave">«Editar» abre sus turnos y su capacidad en una ventana</span>
      </div>

      {servicios.length === 0 ? (
        <EstadoVacio
          titulo="Sin servicios para esta fecha"
          descripcion="No hay programación registrada para el día seleccionado."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Servicio</TableHead>
              <TableHead className="hidden md:table-cell">Estado</TableHead>
              <TableHead className="hidden text-right md:table-cell">Planif.</TableHead>
              <TableHead className="hidden text-right md:table-cell">Capacidad</TableHead>
              <TableHead className="hidden text-right md:table-cell">Retenidas</TableHead>
              <TableHead className="hidden text-right md:table-cell">Entregadas</TableHead>
              <TableHead className="text-right">Disponibles</TableHead>
              <TableHead className="text-right">Acción</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {servicios.map((servicio) => (
              <FilaServicioCupos key={servicio.id} servicio={servicio} alEditar={alEditar} />
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
