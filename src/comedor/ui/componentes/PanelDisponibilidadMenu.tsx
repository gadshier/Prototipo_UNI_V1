"use client";

import type { ReactNode } from "react";
import { CheckCircle2, Ticket } from "lucide-react";
import { formatearHora, type Contadores, type Reserva, type Servicio } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { infoEstadoServicio } from "./etiquetas";
import { plural } from "./plural";

type Props = {
  servicio: Servicio;
  contadores: Contadores;
  estadoMostrado: "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO";
  nivel: "HAY" | "POCAS" | "AGOTADO";
  reserva?: Reserva;
  tieneRacion: boolean;
  posicionEspera: number | null;
  mensajeAccion: string | null;
  alReservar: () => void;
  alVerReserva: () => void;
  alUnirseAEspera: () => void;
  /** Tarjeta del menú: va entre la banda de disponibilidad y la acción de reservar (primero se ve la comida). */
  menu: ReactNode;
};

/**
 * Banda breve de disponibilidad (raciones y horarios), el menú y la única acción del estudiante: reservar.
 * La intención de asistir sigue en el dominio (`registrarIntencion`), sin botón en esta tarjeta.
 */
export function PanelDisponibilidadMenu({
  servicio,
  contadores,
  estadoMostrado,
  nivel,
  reserva,
  tieneRacion,
  posicionEspera,
  mensajeAccion,
  alReservar,
  alVerReserva,
  alUnirseAEspera,
  menu,
}: Props) {
  const chipServicio = infoEstadoServicio(estadoMostrado);
  const textoDisponibilidad =
    nivel === "AGOTADO"
      ? "Agotado"
      : nivel === "POCAS"
        ? `Quedan pocas (${contadores.disponibles})`
        : plural(contadores.disponibles, "disponible", "disponibles");

  return (
    <>
      <section
        aria-label="Disponibilidad del servicio"
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-tarjeta border border-linea bg-superficie px-4 py-3 shadow-1"
      >
        <div className="flex min-w-0 flex-col">
          <p className="cifras text-cuerpo font-semibold text-acento">{textoDisponibilidad}</p>
          <p className="cifras text-nota text-texto-suave">
            Atención {formatearHora(servicio.horaServicio)} · Reservas {servicio.abreReservas} – {servicio.cierraReservas}
          </p>
        </div>
        <ChipEstado tono={chipServicio.tono} texto={chipServicio.texto} />
      </section>

      {menu}

      {mensajeAccion && (
        <Alert variant="destructive">
          <AlertTitle>Aviso</AlertTitle>
          <AlertDescription>{mensajeAccion}</AlertDescription>
        </Alert>
      )}

      <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
        {tieneRacion ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2.5 text-cuerpo-sm font-semibold text-verde-texto">
              <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
              <div>
                <p>
                  {reserva?.estado === "CONFIRMADA"
                    ? "Ya tienes una reserva confirmada en este servicio"
                    : "Ya recibiste tu ración en este servicio"}
                </p>
                <p className="font-normal text-texto-suave">
                  Solo se permite una ración por estudiante en cada servicio.
                </p>
              </div>
            </div>
            {reserva && (reserva.estado === "CONFIRMADA" || reserva.estado === "ENTREGADA") && (
              <Button type="button" className="w-full" onClick={alVerReserva}>
                <Ticket aria-hidden />
                Ver mi reserva
              </Button>
            )}
          </div>
        ) : estadoMostrado === "ABIERTO" ? (
          <div className="flex flex-col gap-1.5">
            <Button type="button" className="w-full" onClick={alReservar}>
              Reservar ración
            </Button>
            <p className="text-center text-nota text-texto-suave">
              Reservas aquí; en la puerta solo pasas tu carnet o muestras el QR.
            </p>
          </div>
        ) : estadoMostrado === "COMPLETO" ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-cuerpo-sm font-semibold text-texto">No quedan raciones disponibles</p>
              <ChipEstado tono="rojo" texto="Agotado" />
            </div>
            {posicionEspera !== null ? (
              <p className="cifras rounded-control border border-ambar-borde bg-ambar-suave px-3 py-2.5 text-cuerpo-sm font-semibold text-ambar-texto">
                Estás en la lista de espera (puesto {posicionEspera}). Estar en espera no promete ración.
              </p>
            ) : (
              <>
                <Button type="button" className="w-full" onClick={alUnirseAEspera}>
                  Entrar a lista de espera
                </Button>
                <p className="text-nota text-texto-suave">
                  Si otra persona cancela o vence su reserva, se libera el cupo. Anotarse no promete ración.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <p className="text-cuerpo-sm font-semibold text-texto">
              {estadoMostrado === "PLANIFICADO"
                ? `Las reservas aún no abren (referencia ${servicio.abreReservas})`
                : "Las reservas de este servicio están cerradas"}
            </p>
            <p className="text-nota text-texto-suave">Puedes consultar el menú mientras tanto.</p>
          </div>
        )}

      </section>
    </>
  );
}
