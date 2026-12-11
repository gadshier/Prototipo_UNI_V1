"use client";

import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { anunciarReinicio } from "@/compartido/estado/almacen";
import { Button } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  /** Acción que devuelve la demo a la semilla (viene de `aplicacion/`). */
  alReiniciar: () => void;
  etiqueta?: string;
  /** `compacto` muestra solo el icono (con nombre accesible). */
  compacto?: boolean;
  className?: string;
};

/**
 * Reinicia la demo en un clic y confirma con un aviso breve. Tolera clics
 * repetidos: el reinicio es idempotente (vuelve a la misma semilla) y el aviso
 * no se duplica. Además avisa a las otras ventanas del mismo navegador para que
 * los almacenes abiertos aquí también vuelvan a la semilla allí (si no, una
 * ventana con La Burra corriendo volvería a guardar su estado viejo).
 */
export function BotonReiniciarDemo({ alReiniciar, etiqueta = "Reiniciar demo", compacto, className }: Props) {
  return (
    <Button
      type="button"
      variant="outline"
      size={compacto ? "icon" : "default"}
      aria-label={compacto ? etiqueta : undefined}
      title={compacto ? etiqueta : undefined}
      className={cn(className)}
      onClick={() => {
        alReiniciar();
        anunciarReinicio();
        // Con `id`, un doble clic actualiza el mismo aviso en vez de apilar dos.
        toast.success("Demo reiniciada", { id: "demo-reiniciada", description: "Todo volvió a los datos iniciales." });
      }}
    >
      <RotateCcw aria-hidden />
      {!compacto && etiqueta}
    </Button>
  );
}
