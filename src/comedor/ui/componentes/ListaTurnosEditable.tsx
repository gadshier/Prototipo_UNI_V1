"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { acciones, formatearHora, type Servicio, type Turno } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Progress } from "@/compartido/ui/progress";
import { DialogoEditarTurno } from "./DialogoEditarTurno";
import { tituloServicio } from "./etiquetas";
import { plural } from "./plural";

type OcupacionTurno = {
  turno: Turno;
  ocupacion: number;
  libres: number;
  lleno: boolean;
};

type Props = {
  servicio: Servicio;
  ocupaciones: OcupacionTurno[];
  disponiblesServicio: number;
};

/** Lista de turnos del servicio con ocupación y acceso al editor de cada turno. */
export function ListaTurnosEditable({ servicio, ocupaciones, disponiblesServicio }: Props) {
  const [turnoActivo, setTurnoActivo] = useState<OcupacionTurno | null>(null);
  const [aperturas, setAperturas] = useState(0);
  const [errorDialogo, setErrorDialogo] = useState<string | null>(null);

  const guardarUnaVez = useAccionUnica(guardarTurno);

  /**
   * Al cerrar el editor (Escape, «Cancelar» o guardar) el foco vuelve a su «Editar turno».
   * Hace falta a mano: el editor se desmonta al cerrarse y, dentro de la ventana de edición
   * del servicio (O1-C), el foco quedaba en el documento en vez de en el botón.
   */
  function devolverFoco(turnoId: string) {
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`[data-editar-turno="${turnoId}"]`)?.focus();
    });
  }

  function abrirEditor(item: OcupacionTurno) {
    setErrorDialogo(null);
    setTurnoActivo(item);
    setAperturas((n) => n + 1);
  }

  function guardarTurno(turnoId: string, inicio: number, fin: number, capacidad: number) {
    setErrorDialogo(null);
    const res = acciones.editarTurno(turnoId, inicio, fin, capacidad);
    if (!res.ok) {
      setErrorDialogo(res.mensaje);
      toast.error(res.mensaje);
      return;
    }
    toast.success("Turno actualizado");
    setTurnoActivo(null);
    devolverFoco(turnoId);
  }

  const libresTotales = ocupaciones.reduce((s, item) => s + item.libres, 0);

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="titulo-seccion text-subtitulo text-texto">Turnos del servicio</h2>
          <p className="cifras text-nota text-texto-suave">
            {tituloServicio(servicio)} · Sitios libres totales en turnos: {libresTotales}
          </p>
        </div>
      </div>

      {ocupaciones.length === 0 ? (
        <EstadoVacio
          titulo="Sin turnos configurados"
          descripcion="Este servicio no tiene turnos registrados."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {ocupaciones.map((item) => {
            const capacidadBase = Math.max(1, item.turno.capacidad);
            const porcentaje = Math.min(100, Math.round((item.ocupacion / capacidadBase) * 100));
            return (
              <div
                key={item.turno.id}
                className="flex flex-col gap-2.5 rounded-control border border-linea bg-fondo p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <p className="cifras font-display text-subtitulo font-semibold text-texto">
                      {formatearHora(item.turno.inicio)} – {formatearHora(item.turno.fin)}
                    </p>
                    <p className="cifras text-cuerpo-sm text-texto-suave">
                      Ocupación: {item.ocupacion} de {plural(item.turno.capacidad, "sitio", "sitios")} ·{" "}
                      {item.lleno ? "Lleno" : plural(item.libres, "libre", "libres")}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    data-editar-turno={item.turno.id}
                    onClick={() => abrirEditor(item)}
                  >
                    <Pencil aria-hidden />
                    Editar turno
                  </Button>
                </div>

                <Progress
                  value={porcentaje}
                  aria-label={`Ocupación del turno ${formatearHora(item.turno.inicio)}`}
                  className="h-2.5"
                />
              </div>
            );
          })}
        </div>
      )}

      {turnoActivo && (
        <DialogoEditarTurno
          key={`${turnoActivo.turno.id}-${aperturas}`}
          abierto={Boolean(turnoActivo)}
          turno={turnoActivo.turno}
          ocupacion={turnoActivo.ocupacion}
          libresOtrosTurnos={Math.max(0, libresTotales - turnoActivo.libres)}
          disponiblesServicio={disponiblesServicio}
          error={errorDialogo}
          ocupado={guardarUnaVez.ocupado}
          alCambiarAbierto={(abierto) => {
            if (!abierto) {
              setTurnoActivo(null);
              devolverFoco(turnoActivo.turno.id);
            }
          }}
          alGuardar={(inicio, fin, capacidad) =>
            guardarUnaVez.ejecutar(turnoActivo.turno.id, inicio, fin, capacidad)
          }
        />
      )}
    </section>
  );
}
