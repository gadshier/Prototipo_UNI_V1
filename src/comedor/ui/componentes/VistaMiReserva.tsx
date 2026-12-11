"use client";

import { useState } from "react";
import { Ticket } from "lucide-react";
import { toast } from "sonner";
import {
  acciones,
  formatearHora,
  selectores,
  useComedor,
  type Servicio,
} from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/compartido/ui/dialog";
import { CarnetDigital } from "./CarnetDigital";
import { infoEstadoReserva, nombreModalidad, tituloServicio } from "./etiquetas";

type Props = {
  servicio: Servicio;
  sesion: string;
  nombreEstudiante: string;
  alIrAMenu: () => void;
  alReservarDeNuevo: () => void;
};

/** Muestra la reserva de la estudiante (confirmada, entregada, cancelada o vencida). */
export function VistaMiReserva({
  servicio,
  sesion,
  nombreEstudiante,
  alIrAMenu,
  alReservarDeNuevo,
}: Props) {
  const reserva = useComedor((e) => selectores.reservaDe(e, servicio.id, sesion));
  const estadoServicio = useComedor((e) => selectores.estadoMostrado(e, servicio.id));
  const tieneRacion = useComedor((e) => selectores.tieneRacion(e, servicio.id, sesion));
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState<string | null>(null);
  function confirmarCancelacion() {
    if (!reserva) return;
    setErrorCancelacion(null);
    const res = acciones.cancelarReserva(reserva.codigo);
    setDialogoAbierto(false);
    if (!res.ok) {
      setErrorCancelacion(res.mensaje);
      return;
    }
    toast.success("Reserva cancelada", {
      description: "Tu ración quedó disponible nuevamente.",
    });
  }
  // «Sí, cancelar reserva» pulsado dos veces mientras el diálogo se cierra cuenta una sola vez.
  const cancelarUnaVez = useAccionUnica(confirmarCancelacion);

  if (!reserva) {
    return (
      <EstadoVacio
        icono={<Ticket />}
        titulo="Sin reserva en este servicio"
        descripcion={`Todavía no tienes una reserva para ${tituloServicio(servicio).toLowerCase()}.`}
        accion={
          <Button type="button" onClick={alIrAMenu}>
            Ir al menú y cupos
          </Button>
        }
      />
    );
  }

  const chip = infoEstadoReserva(reserva.estado);
  const turno = servicio.turnos.find((t) => t.id === reserva.turnoId);
  const horarioTurno = turno ? `${formatearHora(turno.inicio)} – ${formatearHora(turno.fin)}` : "Turno asignado";



  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-tarjeta border border-linea bg-superficie px-5 py-4 shadow-1">
        <div>
          <p className="text-nota text-texto-suave">{tituloServicio(servicio)}</p>
          <p className="cifras text-subtitulo font-semibold text-texto">Reserva {reserva.codigo}</p>
        </div>
        <ChipEstado tono={chip.tono} texto={chip.texto} />
      </div>

      {errorCancelacion && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo cancelar la reserva</AlertTitle>
          <AlertDescription>{errorCancelacion}</AlertDescription>
        </Alert>
      )}

      {reserva.estado === "CONFIRMADA" && (
        <>
          <CarnetDigital
            reserva={reserva}
            servicio={servicio}
            turno={turno}
            nombreEstudiante={nombreEstudiante}
            codigoEstudiante={sesion}
          />
          <Button type="button" variant="destructive" className="w-full" onClick={() => setDialogoAbierto(true)}>
            Cancelar reserva
          </Button>
        </>
      )}

      {reserva.estado === "ENTREGADA" && (
        <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
          <p className="text-cuerpo font-semibold text-texto">Ración entregada</p>
          <p className="text-cuerpo-sm text-texto-suave">
            Tu código ya fue validado en la puerta. No puede utilizarse una segunda vez en este servicio.
          </p>
          <dl className="divide-y divide-linea border-t border-linea pt-1 text-cuerpo-sm">
            <div className="flex justify-between py-2">
              <dt className="text-texto-suave">Turno</dt>
              <dd className="cifras font-semibold text-texto">{horarioTurno}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-texto-suave">Modalidad</dt>
              <dd className="font-semibold text-texto">{nombreModalidad(reserva.modalidad)}</dd>
            </div>
            {reserva.cerradaEn !== undefined && (
              <div className="flex justify-between py-2">
                <dt className="text-texto-suave">Hora de entrega</dt>
                <dd className="cifras font-semibold text-texto">{formatearHora(reserva.cerradaEn)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {reserva.estado === "CANCELADA" && (
        <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
          <p className="text-cuerpo font-semibold text-texto">Reserva cancelada</p>
          <p className="text-cuerpo-sm text-texto-suave">
            Cancelaste esta reserva y tu ración volvió a quedar disponible para otros estudiantes.
          </p>
          {estadoServicio === "ABIERTO" && !tieneRacion && (
            <Button type="button" className="w-full" onClick={alReservarDeNuevo}>
              Volver a reservar
            </Button>
          )}
        </section>
      )}

      {reserva.estado === "VENCIDA" && (
        <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
          <p className="text-cuerpo font-semibold text-texto">Reserva vencida</p>
          <p className="text-cuerpo-sm text-texto-suave">
            La reserva no fue recogida a tiempo y la ración quedó liberada.
          </p>
          {estadoServicio === "ABIERTO" && !tieneRacion && (
            <Button type="button" className="w-full" onClick={alReservarDeNuevo}>
              Reservar nuevamente
            </Button>
          )}
        </section>
      )}

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Cancelar tu reserva {reserva.codigo}?</DialogTitle>
            <DialogDescription>
              Tu ración volverá a quedar disponible. Podrás reservar de nuevo mientras queden cupos en el servicio.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogoAbierto(false)}>
              Mantener reserva
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={cancelarUnaVez.ocupado}
              onClick={() => cancelarUnaVez.ejecutar()}
            >
              Sí, cancelar reserva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
