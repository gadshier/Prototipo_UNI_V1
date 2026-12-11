"use client";

import { useState } from "react";
import { Flame, Lock, LockOpen, TimerOff, Users } from "lucide-react";
import { toast } from "sonner";
import { acciones, useComedor, type Beneficiario, type Reserva } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { plural } from "./plural";

type ResultadoDosALaVez = {
  servicioId: string;
  confirmada: Reserva;
  rechazada: { beneficiario: Beneficiario; motivo: "SIN_CUPO" };
};

type Props = {
  servicioId: string;
  estadoServicio: "PLANIFICADO" | "ABIERTO" | "COMPLETO" | "CERRADO";
};

const NOTA_CONCURRENCIA =
  "Simulación de la regla. La garantía con miles de solicitudes reales la da el servidor de la fase contratada.";

/** Por qué Abrir o Cerrar está deshabilitado (PLAN §1.3: nunca un botón muerto sin explicación). */
const NOTA_ESTADO: Record<Props["estadoServicio"], string> = {
  PLANIFICADO: "Servicio planificado: abre las reservas para empezar a recibirlas.",
  ABIERTO: "Reservas abiertas: puedes cerrarlas cuando termine el plazo.",
  COMPLETO: "Sin raciones disponibles: las reservas siguen abiertas, pero nadie más puede reservar.",
  CERRADO: "Reservas cerradas: la puerta sigue validando. Puedes volver a abrirlas.",
};

/** Barra de operación del servicio y simulaciones de presentación. */
export function BarraSimulaciones({ servicioId, estadoServicio }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [resultadoGuardado, setResultadoDos] = useState<ResultadoDosALaVez | null>(null);
  // El recuadro es del servicio en que se simuló: al cambiar de servicio no se muestra (no quedaría obsoleto).
  const resultadoDos = resultadoGuardado?.servicioId === servicioId ? resultadoGuardado : null;
  const beneficiarios = useComedor((e) => e.beneficiarios);
  // Un doble clic en un botón de la barra cuenta una sola vez
  // (p. ej. «Simular vencimiento» vencería dos reservas).
  const abrirUnaVez = useAccionUnica(abrir);
  const cerrarUnaVez = useAccionUnica(cerrar);
  const altaUnaVez = useAccionUnica(altaDemanda);
  const vencimientoUnaVez = useAccionUnica(vencimiento);
  const dosUnaVez = useAccionUnica(dosALaVez);

  function abrir() {
    setError(null);
    setResultadoDos(null);
    const res = acciones.abrirReservas(servicioId);
    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    toast.success("Reservas abiertas");
  }

  function cerrar() {
    setError(null);
    setResultadoDos(null);
    const res = acciones.cerrarReservas(servicioId);
    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    toast.success("Reservas cerradas");
  }

  function altaDemanda() {
    setError(null);
    setResultadoDos(null);
    const res = acciones.simularAltaDemanda(servicioId);
    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    toast.success(
      res.creadas > 0
        ? `Alta demanda simulada: ${plural(res.creadas, "reserva nueva", "reservas nuevas")} (quedan 5 disponibles)`
        : "Ya quedan 5 o menos raciones disponibles",
    );
  }

  function vencimiento() {
    setError(null);
    setResultadoDos(null);
    const res = acciones.simularVencimiento(servicioId);
    if (!res.ok) {
      setError(res.motivo === "NO_EXISTE" ? "No quedan reservas confirmadas que vencer en este servicio" : res.mensaje);
      return;
    }
    // Con reservas abiertas, el dominio publica solo el aviso a las estudiantes (O1-C, letra L).
    const avisoPublicado = estadoServicio === "ABIERTO" || estadoServicio === "COMPLETO";
    toast.success(`Reserva ${res.reserva.codigo} vencida: 1 ración liberada`, {
      description: avisoPublicado ? "Aviso a estudiantes publicado automáticamente (simulado)" : undefined,
    });
  }

  function dosALaVez() {
    setError(null);
    const res = acciones.simularDosALaVez(servicioId);
    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    setResultadoDos({ servicioId, confirmada: res.confirmada, rechazada: res.rechazada });
    toast.success("Simulación completada: una confirmada y una rechazada");
  }

  // «Reiniciar demo» ya no va en esta tarjeta (O1-C, letra G): queda el icono con confirmación de la barra
  // superior y `?reiniciar=1`. El reinicio remonta la pantalla, así el error y el resultado locales se limpian solos.

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={abrirUnaVez.ocupado || estadoServicio === "ABIERTO" || estadoServicio === "COMPLETO"}
            onClick={() => abrirUnaVez.ejecutar()}
          >
            <LockOpen aria-hidden />
            Abrir reservas
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={cerrarUnaVez.ocupado || estadoServicio === "CERRADO" || estadoServicio === "PLANIFICADO"}
            onClick={() => cerrarUnaVez.ejecutar()}
          >
            <Lock aria-hidden />
            Cerrar reservas
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" disabled={altaUnaVez.ocupado} onClick={() => altaUnaVez.ejecutar()}>
            <Flame aria-hidden />
            Simular alta demanda
          </Button>
          <Button type="button" variant="secondary" disabled={vencimientoUnaVez.ocupado} onClick={() => vencimientoUnaVez.ejecutar()}>
            <TimerOff aria-hidden />
            Simular vencimiento
          </Button>
          <Button type="button" disabled={dosUnaVez.ocupado} onClick={() => dosUnaVez.ejecutar()}>
            <Users aria-hidden />
            Simular dos personas a la vez
          </Button>
        </div>
      </div>

      <p className="text-nota text-texto-suave">{NOTA_ESTADO[estadoServicio]}</p>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Acción no realizada</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {resultadoDos && (
        <div className="flex flex-col gap-3 rounded-control border border-acento-borde bg-acento-suave p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-cuerpo-sm font-semibold text-acento-fuerte">
              Resultado: dos solicitudes por la última ración
            </p>
            <span className="text-nota text-texto-suave">Disponibles tras el cierre: 0</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-control border border-verde-borde bg-superficie p-3">
              <div>
                <p className="text-nota text-texto-suave">Primera solicitud</p>
                <p className="font-semibold text-texto">
                  {beneficiarios.find((b) => b.codigo === resultadoDos.confirmada.beneficiario)?.nombre ??
                    resultadoDos.confirmada.beneficiario}{" "}
                  <span className="cifras text-texto-suave">({resultadoDos.confirmada.codigo})</span>
                </p>
              </div>
              <ChipEstado tono="verde" texto="Confirmada" />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-control border border-rojo-borde bg-superficie p-3">
              <div>
                <p className="text-nota text-texto-suave">Segunda solicitud</p>
                <p className="font-semibold text-texto">
                  {resultadoDos.rechazada.beneficiario.nombre}{" "}
                  <span className="cifras text-texto-suave">({resultadoDos.rechazada.beneficiario.codigo})</span>
                </p>
              </div>
              <ChipEstado tono="rojo" texto="Sin cupo" />
            </div>
          </div>

          <p className="text-nota font-medium text-texto">{NOTA_CONCURRENCIA}</p>
        </div>
      )}

      {!resultadoDos && <p className="text-nota text-texto-suave">{NOTA_CONCURRENCIA}</p>}
    </section>
  );
}
