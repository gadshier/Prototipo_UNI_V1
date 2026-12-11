"use client";

import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  OPCIONES_COMBUSTIBLE,
  acciones,
  type TurnoConductor,
} from "@/burra/aplicacion";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription } from "@/compartido/ui/alert";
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
import { Textarea } from "@/compartido/ui/textarea";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  abierto: boolean;
  alCambiarAbierto: (abierto: boolean) => void;
  turno: TurnoConductor;
  numeroUnidad: string;
};

/** Diálogo para cerrar el turno del conductor con horómetro final, combustible y novedades. */
export function DialogoCerrarTurno({
  abierto,
  alCambiarAbierto,
  turno,
  numeroUnidad,
}: Props) {
  const [horometroTexto, setHorometroTexto] = useState(
    (turno.horometroInicial + 1.2).toFixed(1),
  );
  const [combustible, setCombustible] = useState<number>(
    Math.max(10, turno.combustibleInicial - 25),
  );
  const [novedades, setNovedades] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [prevAbierto, setPrevAbierto] = useState(abierto);
  if (abierto !== prevAbierto) {
    setPrevAbierto(abierto);
    if (abierto) {
      setHorometroTexto((turno.horometroInicial + 1.2).toFixed(1));
      setCombustible(Math.max(10, turno.combustibleInicial - 25));
      setNovedades("");
      setError(null);
    }
  }

  const { ejecutar: confirmarCierre, ocupado } = useAccionUnica(() => {
    const horometroFinal = Number.parseFloat(horometroTexto.replace(",", "."));
    const res = acciones.cerrarTurno({
      horometroFinal,
      combustibleFinal: combustible,
      novedades,
    });
    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    setError(null);
    alCambiarAbierto(false);
    toast.success(`Turno cerrado · Unidad ${numeroUnidad}`, {
      id: "cerrar-turno",
      description: `Horómetro final: ${res.resumen.horometroFinal} h (${res.resumen.horasRecorridas} h recorridas)`,
    });
  });

  return (
    <Dialog open={abierto} onOpenChange={alCambiarAbierto}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Cerrar turno · Unidad {numeroUnidad}</DialogTitle>
          <DialogDescription>
            Registra el horómetro final, el nivel de combustible y cualquier novedad del servicio.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="horometro-final">Horómetro final (h)</Label>
            <Input
              id="horometro-final"
              type="number"
              step="0.1"
              min={turno.horometroInicial}
              value={horometroTexto}
              onChange={(e) => setHorometroTexto(e.target.value)}
              className="cifras"
            />
            <p className="cifras text-nota text-texto-suave">
              Horómetro inicial del turno: {turno.horometroInicial} h
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-cuerpo-sm font-semibold text-texto">
              Nivel de combustible
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {OPCIONES_COMBUSTIBLE.map((op) => {
                const activo = combustible === op.valor;
                return (
                  <button
                    key={op.valor}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setCombustible(op.valor)}
                    className={cn(
                      "min-h-11 rounded-control border px-3 py-2 text-nota font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-acento",
                      activo
                        ? "border-acento bg-acento-suave text-acento-fuerte"
                        : "border-linea-fuerte bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    {op.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="novedades-cierre">Novedades (opcional)</Label>
            <Textarea
              id="novedades-cierre"
              rows={3}
              placeholder="Sin novedades"
              value={novedades}
              onChange={(e) => setNovedades(e.target.value)}
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <TriangleAlert aria-hidden />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => alCambiarAbierto(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={ocupado}
            onClick={() => confirmarCierre()}
          >
            Confirmar cierre de turno
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
