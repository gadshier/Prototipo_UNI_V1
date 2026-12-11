"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { anunciarReinicio } from "@/compartido/estado/almacen";
import { Button } from "@/compartido/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/compartido/ui/dialog";
import { reiniciarDemoComedor } from "./reinicioPantallas";

/**
 * Vía discreta del presentador para reiniciar la demo del Comedor (O1-C, letra G):
 * un icono en la barra superior que pide confirmación antes de volver a la semilla.
 * Hace lo mismo que el botón común (`BotonReiniciarDemo`, que La Burra sigue usando sin
 * confirmación): reinicia, avisa a las otras ventanas y muestra un único aviso.
 * `?reiniciar=1` en la dirección sigue funcionando aparte.
 */
export function BotonReiniciarComedor() {
  const [abierto, setAbierto] = useState(false);
  const confirmado = useRef(false);

  function confirmar() {
    confirmado.current = true;
    setAbierto(false);
    reiniciarDemoComedor();
    anunciarReinicio();
    // Con `id`, un doble reinicio actualiza el mismo aviso en vez de apilar dos.
    toast.success("Demo reiniciada", { id: "demo-reiniciada", description: "Todo volvió a los datos iniciales." });
  }

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Reiniciar demo" title="Reiniciar demo">
          <RotateCcw aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent
        onCloseAutoFocus={(evento) => {
          // Tras reiniciar, la pantalla que lo pida (la puerta: su lector) recupera el foco;
          // el diálogo lo tenía atrapado mientras estaba abierto. Cancelar o Escape: vuelve al icono.
          const destino = confirmado.current
            ? document.querySelector<HTMLElement>("[data-foco-tras-reinicio]")
            : null;
          confirmado.current = false;
          if (destino) {
            evento.preventDefault();
            destino.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Reiniciar la demo</DialogTitle>
          <DialogDescription>
            El Comedor vuelve a los datos iniciales: se pierden las reservas, entregas y ajustes hechos en esta
            presentación.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="button" onClick={confirmar}>
            Reiniciar ahora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
