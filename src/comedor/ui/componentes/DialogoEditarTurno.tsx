"use client";

import { useState } from "react";
import { MAX_CAPACIDAD_TURNO, MENSAJES, formatearHora, type Turno } from "@/comedor/aplicacion";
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
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { plural } from "./plural";

type Props = {
  abierto: boolean;
  turno: Turno;
  ocupacion: number;
  libresOtrosTurnos: number;
  disponiblesServicio: number;
  error: string | null;
  ocupado?: boolean;
  alCambiarAbierto: (abierto: boolean) => void;
  alGuardar: (inicio: number, fin: number, capacidad: number) => void;
};

function parsearHoraMinutos(texto: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(texto.trim());
  if (!match) return null;
  const horas = Number(match[1]);
  const minutos = Number(match[2]);
  if (
    !Number.isInteger(horas) ||
    !Number.isInteger(minutos) ||
    horas < 0 ||
    horas > 23 ||
    minutos < 0 ||
    minutos > 59
  ) {
    return null;
  }
  return horas * 60 + minutos;
}

function parsearEnteroNoNegativo(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^\d+$/.test(limpio)) return null;
  const n = Number.parseInt(limpio, 10);
  return Number.isSafeInteger(n) ? n : null;
}

/** Diálogo para editar horario y capacidad de un turno con validación anticipada. */
export function DialogoEditarTurno({
  abierto,
  turno,
  ocupacion,
  libresOtrosTurnos,
  disponiblesServicio,
  error,
  ocupado = false,
  alCambiarAbierto,
  alGuardar,
}: Props) {
  const [inicioTexto, setInicioTexto] = useState(formatearHora(turno.inicio));
  const [finTexto, setFinTexto] = useState(formatearHora(turno.fin));
  const [capacidadTexto, setCapacidadTexto] = useState(String(turno.capacidad));

  const inicioMin = parsearHoraMinutos(inicioTexto);
  const finMin = parsearHoraMinutos(finTexto);
  const capacidadNum = parsearEnteroNoNegativo(capacidadTexto);

  let razonBloqueo: string | null = null;
  if (inicioMin === null || finMin === null) {
    razonBloqueo = "Ingresa una hora válida en formato HH:mm.";
  } else if (finMin <= inicioMin) {
    razonBloqueo = MENSAJES.HORAS_INCOHERENTES;
  } else if (capacidadNum === null) {
    razonBloqueo = "Ingresa una capacidad entera igual o mayor que cero.";
  } else if (capacidadNum > MAX_CAPACIDAD_TURNO) {
    razonBloqueo = `Cada turno admite como máximo ${MAX_CAPACIDAD_TURNO} sitios.`;
  } else if (capacidadNum < ocupacion) {
    razonBloqueo = `${MENSAJES.BAJO_LO_COMPROMETIDO} (ocupación actual: ${ocupacion}).`;
  } else if (
    // Solo al reducir: ampliar un turno siempre se permite (misma regla que la lógica).
    capacidadNum < turno.capacidad &&
    libresOtrosTurnos + (capacidadNum - ocupacion) < disponiblesServicio
  ) {
    razonBloqueo =
      "No se puede: los turnos quedarían con menos sitios libres que raciones disponibles.";
  }

  function manejarEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    if (razonBloqueo || inicioMin === null || finMin === null || capacidadNum === null) return;
    alGuardar(inicioMin, finMin, capacidadNum);
  }

  return (
    <Dialog open={abierto} onOpenChange={alCambiarAbierto}>
      <DialogContent
        // Mismo criterio que la ventana de edición: bajo la franja «DEMO», alto máximo y desplazamiento
        // propio, para que «Guardar turno» siga a mano con poco alto (1280×720 al 150 %).
        className="top-[calc(50%+1.25rem)] max-h-[calc(100dvh-6rem)] overflow-y-auto"
        // Marca de ventana anidada: mientras está abierta, la ventana de edición ignora Escape (O1-C4).
        data-ventana-anidada=""
      >
        <form onSubmit={manejarEnvio} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Editar turno</DialogTitle>
            <DialogDescription className="cifras">
              Ocupación actual del turno:{" "}
              {plural(ocupacion, "reserva confirmada o entregada", "reservas confirmadas o entregadas")}.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>No se pudo actualizar</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="turno-inicio" className="text-cuerpo-sm font-semibold">
                Hora de inicio
              </Label>
              <Input
                id="turno-inicio"
                type="time"
                value={inicioTexto}
                onChange={(e) => setInicioTexto(e.target.value)}
                className="cifras"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="turno-fin" className="text-cuerpo-sm font-semibold">
                Hora de fin
              </Label>
              <Input
                id="turno-fin"
                type="time"
                value={finTexto}
                onChange={(e) => setFinTexto(e.target.value)}
                className="cifras"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="turno-capacidad" className="text-cuerpo-sm font-semibold">
              Capacidad del turno (sitios)
            </Label>
            <Input
              id="turno-capacidad"
              type="number"
              min={0}
              max={MAX_CAPACIDAD_TURNO}
              step={1}
              value={capacidadTexto}
              onChange={(e) => setCapacidadTexto(e.target.value)}
              aria-describedby="nota-tope-turno"
              className="cifras"
            />
            <p id="nota-tope-turno" className="text-nota text-texto-suave">
              Máximo {MAX_CAPACIDAD_TURNO} sitios por turno.
            </p>
          </div>

          {razonBloqueo && (
            <p id="explicacion-bloqueo-turno" className="rounded-control border border-ambar-borde bg-ambar-suave px-3 py-2 text-nota font-medium text-ambar-texto">
              {razonBloqueo}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => alCambiarAbierto(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={ocupado || Boolean(razonBloqueo)}
              aria-describedby={razonBloqueo ? "explicacion-bloqueo-turno" : undefined}
            >
              Guardar turno
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
