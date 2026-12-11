"use client";

import { useState } from "react";
import { TimerOff } from "lucide-react";
import { toast } from "sonner";
import { MENSAJES, acciones, formatearHora, type Reserva, type Servicio } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/compartido/ui/table";
import { nombreModalidad } from "./etiquetas";
import { plural } from "./plural";

type FilaConfirmada = Reserva & { nombre: string };

type Props = {
  servicio: Servicio;
  estadoMostrado: "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO";
  confirmadas: FilaConfirmada[];
  alVencer: (codigoReserva: string) => void;
};

const POR_PAGINA = 10;

/** Lista de reservas confirmadas con acción «Simular vencimiento» por fila. */
export function TablaReservasConfirmadas({ servicio, estadoMostrado, confirmadas, alVencer }: Props) {
  const [filtro, setFiltro] = useState("");
  const [pagina, setPagina] = useState(0);

  const vencerUnaVez = useAccionUnica(vencerFila);
  const servicioPlanificado = estadoMostrado === "PLANIFICADO";

  const termino = filtro.trim().toLowerCase();
  const filtradas = termino
    ? confirmadas.filter(
        (r) =>
          r.codigo.toLowerCase().includes(termino) ||
          r.nombre.toLowerCase().includes(termino) ||
          r.beneficiario.toLowerCase().includes(termino),
      )
    : confirmadas;

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas - 1);
  // Si la lista se encoge (vencer la única fila de la última página), la página queda fijada en la
  // que se ve: así, cuando la lista vuelve a crecer, la tabla no salta sola a la página anterior.
  if (pagina !== paginaSegura) setPagina(paginaSegura);
  const inicio = paginaSegura * POR_PAGINA;
  const visibles = filtradas.slice(inicio, inicio + POR_PAGINA);

  function etiquetaTurno(turnoId: string): string {
    const turno = servicio.turnos.find((t) => t.id === turnoId);
    return turno ? `${formatearHora(turno.inicio)} – ${formatearHora(turno.fin)}` : turnoId;
  }

  function vencerFila(codigo: string) {
    const res = acciones.simularVencimiento(servicio.id, codigo);
    if (!res.ok) {
      toast.error(res.mensaje);
      return;
    }
    toast.success(`Reserva ${res.reserva.codigo} vencida: 1 ración liberada`);
    alVencer(res.reserva.codigo);
  }

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="titulo-seccion text-subtitulo text-texto">Reservas confirmadas</h2>
          <p className="cifras text-nota text-texto-suave">
            {plural(filtradas.length, "reserva", "reservas")} por recoger · pulsa «Simular vencimiento» para liberar una ración
          </p>
        </div>

        <div className="flex flex-col gap-1 md:w-72">
          <Label htmlFor="filtro-confirmadas" className="text-nota font-semibold text-texto-suave">
            Buscar reserva
          </Label>
          <Input
            id="filtro-confirmadas"
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value);
              setPagina(0);
            }}
            placeholder="Código, nombre o carnet"
            maxLength={40}
          />
        </div>
      </div>

      {servicioPlanificado && (
        <p className="rounded-control border border-linea bg-hundida px-3 py-2 text-nota text-texto-suave">
          Vencimiento deshabilitado: {MENSAJES.SERVICIO_NO_ABIERTO}
        </p>
      )}

      {filtradas.length === 0 ? (
        <EstadoVacio
          titulo={confirmadas.length === 0 ? "Sin reservas confirmadas" : "Sin coincidencias"}
          descripcion={
            confirmadas.length === 0
              ? "No hay reservas activas por recoger en este servicio."
              : "Prueba con otro código de reserva, carnet o nombre."
          }
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reserva</TableHead>
                <TableHead>Estudiante</TableHead>
                <TableHead className="hidden md:table-cell">Turno</TableHead>
                <TableHead className="hidden md:table-cell">Modalidad</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibles.map((r) => (
                <TableRow key={r.codigo}>
                  <TableCell className="whitespace-normal">
                    <span className="cifras font-semibold text-texto">{r.codigo}</span>
                    {r.reasignadaDe && (
                      <span className="mt-1 block">
                        <ChipEstado tono="acento" texto={`De ${r.reasignadaDe}`} />
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium text-texto">{r.nombre}</p>
                    <p className="cifras text-nota text-texto-suave">{r.beneficiario}</p>
                    <p className="cifras mt-0.5 text-nota text-texto-suave md:hidden">
                      {etiquetaTurno(r.turnoId)} · {nombreModalidad(r.modalidad)}
                    </p>
                  </TableCell>
                  <TableCell className="cifras hidden md:table-cell">{etiquetaTurno(r.turnoId)}</TableCell>
                  <TableCell className="hidden md:table-cell">{nombreModalidad(r.modalidad)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={vencerUnaVez.ocupado || servicioPlanificado}
                      onClick={() => vencerUnaVez.ejecutar(r.codigo)}
                      aria-label={`Simular vencimiento de ${r.codigo}`}
                      className="max-md:size-11 max-md:px-0"
                    >
                      <TimerOff aria-hidden />
                      <span className="hidden md:inline">Simular vencimiento</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPaginas > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-linea pt-3">
              <span className="cifras text-nota text-texto-suave">
                Página {paginaSegura + 1} de {totalPaginas} ({inicio + 1}–
                {Math.min(inicio + POR_PAGINA, filtradas.length)} de {filtradas.length})
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={paginaSegura === 0}
                  // Base: la página que se ve (si la última se vació, `pagina` quedó más allá).
                  onClick={() => setPagina(Math.max(0, paginaSegura - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={paginaSegura >= totalPaginas - 1}
                  onClick={() => setPagina(Math.min(totalPaginas - 1, paginaSegura + 1))}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
