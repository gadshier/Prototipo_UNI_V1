"use client";

import {
  Ban,
  Clock,
  GitFork,
  Radio,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  BUS_DEMO_ID,
  RUTAS,
  acciones,
  almacen,
  selectores,
  useBurra,
} from "@/burra/aplicacion";
import { BotonReiniciarDemo } from "@/compartido/componentes/BotonReiniciarDemo";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { Label } from "@/compartido/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/compartido/ui/select";
import {
  motivoNoAplicaRetraso,
  motivoNoAplicaSenal,
  nombreRutaPorId,
  reiniciarAvisosVistos,
} from "./presentacion";

/** Botones de demostración del Centro de control (ESPEC §7.5). */
export function PanelSimulacionAdmin() {
  const flota = useBurra((e) => selectores.flota(e));
  const [rutaObjetivo, setRutaObjetivo] = useState<string>("sjl");
  const [busObjetivo, setBusObjetivo] = useState<string>(BUS_DEMO_ID);
  const [ultimoMensajeError, setUltimoMensajeError] = useState<string | null>(
    null,
  );

  const rutaEstaCancelada = useBurra((e) =>
    selectores.rutaCancelada(e, rutaObjetivo),
  );

  const unidad03 = flota.find((b) => b.id === BUS_DEMO_ID);
  const busSeleccionado =
    flota.find((b) => b.id === busObjetivo) ?? unidad03 ?? flota[0];
  const unidad03Averiada = unidad03?.estado === "AVERIADO";
  // Las simulaciones por unidad solo se ofrecen si su efecto se verá en pantalla.
  const rutaObjetivoRetrasoCancelada = useBurra((e) =>
    busSeleccionado ? selectores.rutaCancelada(e, busSeleccionado.rutaId) : false,
  );
  const motivoRetraso = busSeleccionado
    ? motivoNoAplicaRetraso(busSeleccionado, rutaObjetivoRetrasoCancelada)
    : null;
  const motivoSenal = busSeleccionado ? motivoNoAplicaSenal(busSeleccionado) : null;

  const manejarError = (mensaje: string) => {
    setUltimoMensajeError(mensaje);
    toast.error(mensaje);
  };

  const alSimularAveria03 = () => {
    setUltimoMensajeError(null);
    const res = acciones.reportarFalla(BUS_DEMO_ID);
    if (!res.ok) {
      manejarError(res.mensaje);
      return;
    }
    toast.success("Avería simulada en Unidad 03", {
      description: "Se abrió una incidencia urgente y un aviso para su ruta.",
    });
  };

  const alSimularRetraso = () => {
    setUltimoMensajeError(null);
    const objetivo = busSeleccionado;
    if (!objetivo || motivoRetraso) return;
    const res = acciones.simularRetraso(objetivo.id, 5);
    if (!res.ok) {
      manejarError(res.mensaje);
      return;
    }
    toast.success(`Retraso de 5 min aplicado a Unidad ${objetivo.numeroUnidad}`, {
      description: "El ETA y el estado de la unidad se actualizaron.",
    });
  };

  const alSimularDesvio = () => {
    setUltimoMensajeError(null);
    const res = acciones.simularDesvio(rutaObjetivo);
    if (!res.ok) {
      manejarError(res.mensaje);
      return;
    }
    toast.success(`Desvío simulado en ${nombreRutaPorId(rutaObjetivo)}`, {
      description: "Se registró la incidencia y se avisó a los estudiantes.",
    });
  };

  const alSimularCancelacion = () => {
    setUltimoMensajeError(null);
    const res = acciones.simularCancelacion(rutaObjetivo);
    if (!res.ok) {
      manejarError(res.mensaje);
      return;
    }
    toast.success(`Ruta ${nombreRutaPorId(rutaObjetivo)} marcada sin servicio`, {
      description: "Los buses de esta ruta se detuvieron hasta resolverla.",
    });
  };

  const alSimularPerdidaSenal = () => {
    setUltimoMensajeError(null);
    if (!busSeleccionado || motivoNoAplicaSenal(busSeleccionado)) return;
    const res = acciones.simularPerdidaDeSenal(busSeleccionado.id);
    if (!res.ok) {
      manejarError(res.mensaje);
      return;
    }
    if (res.transmite) {
      toast.success(`Señal restablecida en Unidad ${busSeleccionado.numeroUnidad}`);
    } else {
      toast.warning(`Unidad ${busSeleccionado.numeroUnidad} sin señal (simulación)`);
    }
  };

  // Cada botón de demostración ignora los clics repetidos (doble clic del presentador).
  const averia = useAccionUnica(alSimularAveria03);
  const retraso = useAccionUnica(alSimularRetraso);
  const desvio = useAccionUnica(alSimularDesvio);
  const cancelacion = useAccionUnica(alSimularCancelacion);
  const senal = useAccionUnica(alSimularPerdidaSenal);

  const alReiniciar = () => {
    setUltimoMensajeError(null);
    acciones.reiniciarDemo();
    const estado = almacen.getState();
    reiniciarAvisosVistos(estado.avisos, estado.siguienteId);
  };

  return (
    <section
      aria-labelledby="titulo-acciones-demo"
      className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="space-y-1">
        <h2
          id="titulo-acciones-demo"
          className="titulo-seccion text-subtitulo text-acento"
        >
          Simulación de eventos
        </h2>
        <p className="text-nota text-texto-suave">
          Prueba incidentes en vivo; todos los roles ven el cambio al instante.
        </p>
      </div>

      {/* Selectores objetivo para las simulaciones */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
        <div className="space-y-1.5">
          <Label htmlFor="sim-ruta-objetivo" className="text-nota font-semibold">
            Ruta objetivo
          </Label>
          <Select value={rutaObjetivo} onValueChange={setRutaObjetivo}>
            <SelectTrigger id="sim-ruta-objetivo" className="w-full min-w-0 bg-superficie">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RUTAS.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sim-bus-objetivo" className="text-nota font-semibold">
            Unidad objetivo
          </Label>
          <Select value={busObjetivo} onValueChange={setBusObjetivo}>
            <SelectTrigger id="sim-bus-objetivo" className="w-full min-w-0 bg-superficie">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {flota.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  Unidad {b.numeroUnidad} ({b.nombreRuta})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {ultimoMensajeError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertDescription>{ultimoMensajeError}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={unidad03Averiada || averia.ocupado}
          onClick={() => averia.ejecutar()}
          className="w-full justify-start border-rojo-borde text-rojo-texto hover:bg-rojo-suave hover:text-rojo-texto"
        >
          <TriangleAlert aria-hidden className="size-4" strokeWidth={1.75} />
          Simular avería unidad 03
        </Button>
        {unidad03Averiada && (
          <p className="text-nota text-texto-suave">
            La Unidad 03 ya está averiada; resuelve su incidencia o reinicia la demo.
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={motivoRetraso !== null || retraso.ocupado}
          onClick={() => retraso.ejecutar()}
          className="w-full justify-start"
        >
          <Clock aria-hidden className="size-4" strokeWidth={1.75} />
          {busSeleccionado
            ? `Simular retraso (Unidad ${busSeleccionado.numeroUnidad})`
            : "Simular retraso"}
        </Button>
        {motivoRetraso && <p className="text-nota text-texto-suave">{motivoRetraso}</p>}

        <Button
          type="button"
          variant="outline"
          disabled={desvio.ocupado}
          onClick={() => desvio.ejecutar()}
          className="w-full justify-start"
        >
          <GitFork aria-hidden className="size-4" strokeWidth={1.75} />
          Simular desvío
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={rutaEstaCancelada || cancelacion.ocupado}
          onClick={() => cancelacion.ejecutar()}
          className="w-full justify-start"
        >
          <Ban aria-hidden className="size-4" strokeWidth={1.75} />
          Simular cancelación
        </Button>
        {rutaEstaCancelada && (
          <p className="text-nota text-texto-suave">
            La ruta {nombreRutaPorId(rutaObjetivo)} ya está cancelada.
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={motivoSenal !== null || senal.ocupado}
          onClick={() => senal.ejecutar()}
          className="w-full justify-start"
        >
          <Radio aria-hidden className="size-4" strokeWidth={1.75} />
          {busSeleccionado?.transmite === false
            ? `Restablecer señal (Unidad ${busSeleccionado.numeroUnidad})`
            : "Simular pérdida de señal"}
        </Button>
        {motivoSenal && <p className="text-nota text-texto-suave">{motivoSenal}</p>}

        <div className="border-t border-linea pt-2">
          <BotonReiniciarDemo
            alReiniciar={alReiniciar}
            className="w-full justify-center"
          />
        </div>
      </div>
    </section>
  );
}
