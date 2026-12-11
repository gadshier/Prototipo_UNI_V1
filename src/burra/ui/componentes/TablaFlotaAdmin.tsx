"use client";

import { Bus, FilterX } from "lucide-react";
import {
  RUTAS,
  type BusEnMapa,
  type EstadoMostrado,
} from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Button } from "@/compartido/ui/button";
import { Label } from "@/compartido/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/compartido/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/compartido/ui/table";
import { cn } from "@/compartido/utilidades/cn";
import {
  ETIQUETA_ESTADO_BUS,
  TONO_ESTADO_BUS,
  colorRutaPorId,
  formatearUltimaSenal,
} from "./presentacion";

type Props = {
  flota: BusEnMapa[];
  filtroRuta: string;
  alCambiarFiltroRuta: (rutaId: string) => void;
  filtroEstado: EstadoMostrado | "TODOS";
  alCambiarFiltroEstado: (estado: EstadoMostrado | "TODOS") => void;
  busSeleccionadoId: string | null;
  alSeleccionarBus: (busId: string) => void;
};

const ESTADOS_FILTRO: EstadoMostrado[] = [
  "EN_RUTA",
  "RETRASADO",
  "AVERIADO",
  "SIN_SENAL",
  "DETENIDO",
  "FUERA_DE_SERVICIO",
];

/** Tabla de unidades de la flota con filtros por ruta y estado (ESPEC §7.5). */
export function TablaFlotaAdmin({
  flota,
  filtroRuta,
  alCambiarFiltroRuta,
  filtroEstado,
  alCambiarFiltroEstado,
  busSeleccionadoId,
  alSeleccionarBus,
}: Props) {
  const filas = flota.filter((bus) => {
    if (filtroRuta !== "TODAS" && bus.rutaId !== filtroRuta) return false;
    if (filtroEstado !== "TODOS" && bus.estadoMostrado !== filtroEstado) {
      return false;
    }
    return true;
  });

  const hayFiltros = filtroRuta !== "TODAS" || filtroEstado !== "TODOS";

  return (
    <section
      aria-labelledby="titulo-tabla-unidades"
      className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2
            id="titulo-tabla-unidades"
            className="titulo-seccion text-subtitulo text-acento"
          >
            Tabla de unidades
          </h2>
          <p className="cifras text-nota text-texto-suave">
            Mostrando {filas.length} de {flota.length} unidades · Conductores y
            señales ficticios
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="filtro-ruta-flota" className="text-nota font-semibold">
              Filtrar por ruta
            </Label>
            <Select value={filtroRuta} onValueChange={alCambiarFiltroRuta}>
              <SelectTrigger
                id="filtro-ruta-flota"
                aria-label="Filtrar unidades por ruta"
                className="min-w-[13rem] bg-superficie"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODAS">Todas las rutas</SelectItem>
                {RUTAS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="filtro-estado-flota" className="text-nota font-semibold">
              Filtrar por estado
            </Label>
            <Select
              value={filtroEstado}
              onValueChange={(v) =>
                alCambiarFiltroEstado(v as EstadoMostrado | "TODOS")
              }
            >
              <SelectTrigger
                id="filtro-estado-flota"
                aria-label="Filtrar unidades por estado"
                className="min-w-[11rem] bg-superficie"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos los estados</SelectItem>
                {ESTADOS_FILTRO.map((est) => (
                  <SelectItem key={est} value={est}>
                    {ETIQUETA_ESTADO_BUS[est]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hayFiltros && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                alCambiarFiltroRuta("TODAS");
                alCambiarFiltroEstado("TODOS");
              }}
            >
              <FilterX aria-hidden className="size-4" strokeWidth={1.75} />
              Limpiar filtros
            </Button>
          )}
        </div>
      </div>

      {filas.length === 0 ? (
        <EstadoVacio
          icono={<Bus aria-hidden strokeWidth={1.75} />}
          titulo="Ninguna unidad coincide con el filtro"
          descripcion="Cambia la ruta o el estado seleccionado para ver la flota disponible."
          accion={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                alCambiarFiltroRuta("TODAS");
                alCambiarFiltroEstado("TODOS");
              }}
            >
              Mostrar todas las unidades
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unidad</TableHead>
              <TableHead>Ruta</TableHead>
              <TableHead>Conductor (ficticio)</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Última señal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((bus) => {
              const seleccionada = bus.id === busSeleccionadoId;
              const color = colorRutaPorId(bus.rutaId);
              return (
                <TableRow
                  key={bus.id}
                  data-state={seleccionada ? "selected" : undefined}
                  onClick={() => alSeleccionarBus(bus.id)}
                  className={cn(
                    "cursor-pointer",
                    seleccionada && "bg-acento-suave/60",
                  )}
                >
                  <TableCell className="cifras font-semibold text-texto">
                    {/* Botón para llegar con teclado; el clic sube a la fila. */}
                    <button
                      type="button"
                      aria-pressed={seleccionada}
                      className="-mx-1 inline-flex min-h-11 items-center rounded-control px-1 text-left focus-visible:outline-2 focus-visible:outline-acento"
                    >
                      Unidad {bus.numeroUnidad}
                      {bus.tipo === "MINIBUS" && (
                        <span className="ml-1.5 text-nota font-normal text-texto-suave">
                          (Minibús)
                        </span>
                      )}
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      {color && (
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                      )}
                      {bus.nombreRuta}
                    </span>
                  </TableCell>
                  <TableCell className="text-texto-suave">
                    {bus.conductor}
                  </TableCell>
                  <TableCell>
                    <ChipEstado
                      tono={TONO_ESTADO_BUS[bus.estadoMostrado]}
                      texto={ETIQUETA_ESTADO_BUS[bus.estadoMostrado]}
                    />
                  </TableCell>
                  <TableCell className="cifras text-right text-nota text-texto-suave">
                    {formatearUltimaSenal(bus.segundosDesdeSenal)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
