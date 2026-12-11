"use client";

import { CheckCircle2, Eye, RefreshCw, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  acciones,
  selectores,
  useBurra,
  type BusEnMapa,
  type Incidencia,
} from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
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
import { Label } from "@/compartido/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/compartido/ui/select";
import {
  ETIQUETA_ESTADO_INCIDENCIA,
  ETIQUETA_TIPO_INCIDENCIA,
  TONO_ESTADO_INCIDENCIA,
  formatearHoraSimulada,
  nombreRutaPorId,
} from "./presentacion";

type Props = {
  incidencia: Incidencia | null;
  flota: BusEnMapa[];
  alCerrar: () => void;
};

/** Diálogo «Gestionar incidencia»: En revisión, Asignar reemplazo y Resuelta. */
export function DialogoGestionIncidencia({ incidencia, flota, alCerrar }: Props) {
  if (!incidencia) return null;
  // `key` reinicia la elección de reemplazo y el error al cambiar de incidencia.
  return (
    <DialogoAbierto
      key={incidencia.id}
      incidencia={incidencia}
      flota={flota}
      alCerrar={alCerrar}
    />
  );
}

function DialogoAbierto({
  incidencia,
  flota,
  alCerrar,
}: Props & { incidencia: Incidencia }) {
  const disponibles = useBurra((e) =>
    selectores.busesDisponiblesParaReemplazo(e),
  );
  const [busReemplazoElegido, setBusReemplazoElegido] = useState<string>("");
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  const esResuelta = incidencia.estado === "RESUELTA";
  const enRevision = incidencia.estado === "EN_REVISION";
  const busAfectado = incidencia.busId
    ? flota.find((b) => b.id === incidencia.busId)
    : undefined;
  const reemplazoActual = incidencia.busReemplazoId
    ? flota.find((b) => b.id === incidencia.busReemplazoId)
    : undefined;

  const valorSelect =
    disponibles.some((b) => b.id === busReemplazoElegido)
      ? busReemplazoElegido
      : (disponibles[0]?.id ?? "");

  const alPasarRevision = () => {
    setErrorAccion(null);
    const res = acciones.gestionarIncidencia(incidencia.id, "EN_REVISION");
    if (!res.ok) {
      setErrorAccion(res.mensaje);
      toast.error(res.mensaje);
      return;
    }
    toast.success("Incidencia pasada a En revisión");
  };

  const alAsignarReemplazo = () => {
    setErrorAccion(null);
    // Un reemplazo ya asignado no se sobrescribe (evita repetir el aviso al estudiante).
    if (reemplazoActual) return;
    if (!valorSelect) {
      const msg = "No hay unidades disponibles como reemplazo.";
      setErrorAccion(msg);
      toast.error(msg);
      return;
    }
    const res = acciones.asignarReemplazo(incidencia.id, valorSelect);
    if (!res.ok) {
      setErrorAccion(res.mensaje);
      toast.error(res.mensaje);
      return;
    }
    const elegido = disponibles.find((b) => b.id === valorSelect);
    toast.success(
      `Reemplazo asignado: Unidad ${elegido?.numeroUnidad ?? valorSelect}`,
      {
        description: "Se publicó un aviso actualizado para los estudiantes.",
      },
    );
  };

  const alMarcarResuelta = () => {
    setErrorAccion(null);
    const res = acciones.gestionarIncidencia(incidencia.id, "RESUELTA");
    if (!res.ok) {
      setErrorAccion(res.mensaje);
      toast.error(res.mensaje);
      return;
    }
    toast.success("Incidencia marcada como Resuelta");
    alCerrar();
  };

  // Los botones del diálogo ignoran el doble clic del presentador.
  const revision = useAccionUnica(alPasarRevision);
  const reemplazo = useAccionUnica(alAsignarReemplazo);
  const resolver = useAccionUnica(alMarcarResuelta);

  return (
    <Dialog
      open
      onOpenChange={(abierto) => {
        if (!abierto) {
          setErrorAccion(null);
          alCerrar();
        }
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
        showCloseButton={false}
      >
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>Gestionar incidencia</DialogTitle>
            <ChipEstado
              tono={TONO_ESTADO_INCIDENCIA[incidencia.estado]}
              texto={ETIQUETA_ESTADO_INCIDENCIA[incidencia.estado]}
            />
          </div>
          <DialogDescription>
            {ETIQUETA_TIPO_INCIDENCIA[incidencia.tipo]} ·{" "}
            {nombreRutaPorId(incidencia.rutaId)}
            {busAfectado ? ` · Unidad ${busAfectado.numeroUnidad}` : ""} ·{" "}
            {formatearHoraSimulada(incidencia.creadaEn)} (simulado)
          </DialogDescription>
        </DialogHeader>

        {/* min-w-0: sin esto, el texto largo del selector ensancha el diálogo en celular */}
        <div className="min-w-0 space-y-4">
          <p className="rounded-control border border-linea bg-fondo px-3.5 py-2.5 text-cuerpo-sm text-texto">
            {incidencia.descripcion}
          </p>

          {reemplazoActual && (
            <p className="rounded-control border border-acento-borde bg-acento-suave px-3.5 py-2 text-cuerpo-sm font-semibold text-acento-fuerte">
              Bus de reemplazo asignado: Unidad {reemplazoActual.numeroUnidad} (
              {reemplazoActual.tipo === "MINIBUS" ? "Minibús" : "Bus"})
            </p>
          )}

          {errorAccion && (
            <Alert variant="destructive">
              <TriangleAlert aria-hidden />
              <AlertDescription>{errorAccion}</AlertDescription>
            </Alert>
          )}

          {/* Asignar bus de reemplazo */}
          <div className="space-y-2 rounded-control border border-linea p-4">
            <Label
              htmlFor="select-bus-reemplazo"
              className="text-cuerpo-sm font-semibold text-texto"
            >
              Asignar bus de reemplazo
            </Label>
            <p className="text-nota text-texto-suave">
              Asigna una unidad disponible antes de marcar la incidencia como
              resuelta (etiqueta de demostración).
            </p>
            {reemplazoActual ? (
              <p className="text-nota text-texto-suave">
                Esta incidencia ya tiene reemplazo asignado (Unidad{" "}
                {reemplazoActual.numeroUnidad}). Para otro cambio, márcala como
                resuelta o reinicia la demo.
              </p>
            ) : disponibles.length > 0 ? (
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                <Select
                  value={valorSelect}
                  onValueChange={setBusReemplazoElegido}
                  disabled={esResuelta}
                >
                  <SelectTrigger
                    id="select-bus-reemplazo"
                    aria-label="Elegir bus de reemplazo"
                    className="w-full min-w-0 flex-1 bg-superficie"
                  >
                    <SelectValue placeholder="Elegir unidad disponible" />
                  </SelectTrigger>
                  <SelectContent>
                    {disponibles.map((bus) => (
                      <SelectItem key={bus.id} value={bus.id}>
                        Unidad {bus.numeroUnidad} (
                        {bus.tipo === "MINIBUS" ? "Minibús" : "Bus"} ·{" "}
                        {nombreRutaPorId(bus.rutaId)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={esResuelta || !valorSelect || reemplazo.ocupado}
                  onClick={() => reemplazo.ejecutar()}
                >
                  <RefreshCw aria-hidden className="size-4" strokeWidth={1.75} />
                  Asignar reemplazo
                </Button>
              </div>
            ) : (
              <p className="text-nota text-texto-suave">
                No hay unidades detenidas o fuera de servicio disponibles para
                reemplazo en este momento.
              </p>
            )}
          </div>

          {/* Cambios de estado */}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={esResuelta || enRevision || revision.ocupado}
              onClick={() => revision.ejecutar()}
            >
              <Eye aria-hidden className="size-4" strokeWidth={1.75} />
              En revisión
            </Button>

            <Button
              type="button"
              variant="default"
              disabled={esResuelta || resolver.ocupado}
              onClick={() => resolver.ejecutar()}
            >
              <CheckCircle2 aria-hidden className="size-4" strokeWidth={1.75} />
              Marcar como Resuelta
            </Button>
          </div>
          {enRevision && !esResuelta && (
            <p className="text-nota text-texto-suave">
              Esta incidencia ya se encuentra en revisión. Puedes asignar un
              reemplazo o marcarla como resuelta.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={alCerrar}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
