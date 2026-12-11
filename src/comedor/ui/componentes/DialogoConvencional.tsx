"use client";

import { useState } from "react";
import { Package, Utensils } from "lucide-react";
import type { Modalidad } from "@/comedor/aplicacion";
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
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  abierto: boolean;
  carnetInicial?: string;
  error: string | null;
  alCambiarAbierto: (abierto: boolean) => void;
  alConfirmar: (modalidad: Modalidad, carnet?: string) => void;
  /** Mientras se registra, el botón queda deshabilitado (evita la doble entrega). */
  ocupado?: boolean;
  /** Al cerrarse, devuelve el foco al lector de la puerta en lugar del botón que lo abrió. */
  alCerrarEnfocar?: () => void;
};

/** Diálogo para registrar entrega convencional (sin reserva previa, carnet opcional). */
export function DialogoConvencional({
  abierto,
  carnetInicial = "",
  error,
  alCambiarAbierto,
  alConfirmar,
  ocupado = false,
  alCerrarEnfocar,
}: Props) {
  const [modalidad, setModalidad] = useState<Modalidad>("COMEDOR");
  const [carnet, setCarnet] = useState(carnetInicial);

  function manejarEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    alConfirmar(modalidad, carnet.trim() || undefined);
  }

  return (
    <Dialog open={abierto} onOpenChange={alCambiarAbierto}>
      <DialogContent
        onCloseAutoFocus={(e) => {
          if (!alCerrarEnfocar) return;
          e.preventDefault();
          alCerrarEnfocar();
        }}
      >
        <form onSubmit={manejarEnvio} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Excepción: atención sin reserva</DialogTitle>
            <DialogDescription>
              Para quien llegó sin reservar en la app (atención convencional). Descuenta del mismo total de raciones
              disponibles del servicio.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>No se pudo registrar</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-cuerpo-sm font-semibold text-texto">Modalidad</span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Modalidad convencional">
              {(
                [
                  { valor: "COMEDOR" as const, etiqueta: "En comedor", Icono: Utensils },
                  { valor: "LLEVAR" as const, etiqueta: "Para llevar", Icono: Package },
                ] as const
              ).map(({ valor, etiqueta, Icono }) => {
                const activo = modalidad === valor;
                return (
                  <button
                    key={valor}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => setModalidad(valor)}
                    className={cn(
                      "flex h-12 items-center justify-center gap-2 rounded-control border px-3 text-cuerpo-sm font-semibold transition-colors duration-150",
                      activo
                        ? "border-acento bg-acento-suave text-acento-fuerte"
                        : "border-linea-fuerte bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    <Icono aria-hidden className="size-4" strokeWidth={1.75} />
                    {etiqueta}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="carnet-convencional" className="text-cuerpo-sm font-semibold">
              Carnet del estudiante (opcional)
            </Label>
            <Input
              id="carnet-convencional"
              value={carnet}
              onChange={(e) => setCarnet(e.target.value)}
              placeholder="Ej. 20260001B"
              className="cifras h-12 text-base"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={32}
            />
            <p className="text-nota text-texto-suave">
              Si queda vacío, la entrega se registra como persona sin identificar.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => alCambiarAbierto(false)}>
              Cancelar
            </Button>
            <Button type="submit" size="lg" disabled={ocupado}>
              Confirmar entrega
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
