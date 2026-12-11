"use client";

import { selectores, useComedor, type Servicio } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/compartido/ui/dialog";
import { Label } from "@/compartido/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { ListaTurnosEditable } from "./ListaTurnosEditable";
import { PanelAjusteCapacidad } from "./PanelAjusteCapacidad";
import { infoEstadoServicio, tituloServicio } from "./etiquetas";

type Props = {
  abierta: boolean;
  /** Servicios que se pueden elegir en la ventana (los del día mostrado en la tabla). */
  servicios: Servicio[];
  servicio: Servicio;
  alCambiarServicio: (id: string) => void;
  alCambiarAbierta: (abierta: boolean) => void;
};

/**
 * Ventana de edición de un servicio (O1-C, letras I y J): al pulsar «Editar» en la tabla se abre aquí,
 * con un selector para cambiar de servicio sin cerrar, el título del servicio que se edita, sus turnos y
 * el ajuste de capacidad (con los mismos topes: 1000 por turno y 2000 por servicio).
 * Mientras está abierta se entiende que se edita; al cerrarla no queda ningún rótulo «Editando».
 * Escape o «Cerrar» la cierran y el foco vuelve al «Editar» del servicio editado.
 */
export function VentanaEdicionServicio({ abierta, servicios, servicio, alCambiarServicio, alCambiarAbierta }: Props) {
  const contadores = useComedor((e) => selectores.contadores(e, servicio.id));
  const estadoMostrado = useComedor((e) => selectores.estadoMostrado(e, servicio.id));
  const ocupaciones = useComedor((e) => selectores.ocupacionTurnos(e, servicio.id));
  const chip = infoEstadoServicio(estadoMostrado);

  return (
    <Dialog open={abierta} onOpenChange={alCambiarAbierta}>
      <DialogContent
        // Algo más abajo que el centro y con alto máximo: no queda bajo la franja «DEMO» de arriba.
        className="top-[calc(50%+1.25rem)] max-h-[calc(100dvh-6rem)] overflow-y-auto sm:max-w-3xl lg:max-w-5xl"
        onEscapeKeyDown={(evento) => {
          // O1-C4: con «Editar turno» abierta encima, el Escape es solo suyo. Radix decide qué capa es la
          // de arriba con un dato de su último render; si la anidada se abrió con teclado ese dato puede
          // llegar tarde y el mismo Escape cerraba las dos. Se mira el DOM, que en ese instante sigue
          // teniendo la anidada abierta (se desmonta después del evento).
          if (document.querySelector('[data-ventana-anidada][data-state="open"]')) evento.preventDefault();
        }}
        onCloseAutoFocus={(evento) => {
          // El foco vuelve al «Editar» del servicio que se estaba editando (puede no ser el que abrió la ventana).
          const boton = document.querySelector<HTMLButtonElement>(`[data-editar-servicio="${servicio.id}"]`);
          if (boton) {
            evento.preventDefault();
            boton.focus();
          }
        }}
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="font-display text-titulo font-bold text-texto">
            Editar {tituloServicio(servicio).toLowerCase()}
          </DialogTitle>
          <DialogDescription>
            Turnos y capacidad de este servicio. Cada cambio se aplica al momento y queda en el registro de cambios.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 rounded-control border border-linea bg-fondo p-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <Label htmlFor="servicio-a-editar" className="text-nota font-semibold text-texto-suave">
              Servicio a editar
            </Label>
            <Select value={servicio.id} onValueChange={alCambiarServicio}>
              <SelectTrigger id="servicio-a-editar" className="h-11 min-w-56 bg-superficie font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {servicios.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {tituloServicio(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ChipEstado tono={chip.tono} texto={chip.texto} />
            <p className="cifras text-cuerpo-sm text-texto-suave">
              Capacidad <span className="font-semibold text-texto">{contadores.capacidad}</span> · Disponibles{" "}
              <span className="font-semibold text-acento">{contadores.disponibles}</span>
            </p>
          </div>
        </div>

        {/* Dentro de la ventana las tarjetas no llevan sombra (no se apilan elevaciones). */}
        <div className="grid min-w-0 gap-4 lg:grid-cols-12 [&_section]:shadow-none">
          <div className="min-w-0 lg:col-span-7">
            {/* `key` por servicio: al cambiar de servicio no quedan errores ni textos del anterior. */}
            <ListaTurnosEditable
              key={servicio.id}
              servicio={servicio}
              ocupaciones={ocupaciones}
              disponiblesServicio={contadores.disponibles}
            />
          </div>
          <div className="min-w-0 lg:col-span-5">
            <PanelAjusteCapacidad
              key={servicio.id}
              servicio={servicio}
              contadores={contadores}
              libresEnTurnos={ocupaciones.reduce((suma, t) => suma + t.libres, 0)}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
