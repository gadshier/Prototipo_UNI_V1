"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, Package, Utensils } from "lucide-react";
import { toast } from "sonner";
import {
  acciones,
  formatearHora,
  selectores,
  useComedor,
  type Modalidad,
  type Servicio,
} from "@/comedor/aplicacion";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";
import { nombreModalidad, tituloServicio } from "./etiquetas";
import { plural } from "./plural";

type Props = {
  servicio: Servicio;
  sesion: string;
  nombreEstudiante: string;
  alVolver: () => void;
  alConfirmar: () => void;
  alIrAEspera: () => void;
};

type Paso = "MODALIDAD" | "TURNO" | "RESUMEN";

/** Flujo en tres pasos cortos para reservar una ración desde celular. */
export function FlujoReserva({
  servicio,
  sesion,
  nombreEstudiante,
  alVolver,
  alConfirmar,
  alIrAEspera,
}: Props) {
  const ocupaciones = useComedor((e) => selectores.ocupacionTurnos(e, servicio.id));
  const contadores = useComedor((e) => selectores.contadores(e, servicio.id));

  const [paso, setPaso] = useState<Paso>("MODALIDAD");
  const [modalidad, setModalidad] = useState<Modalidad>("COMEDOR");
  const [turnoId, setTurnoId] = useState<string>(() => {
    const primeroLibre = ocupaciones.find((o) => !o.lleno);
    return primeroLibre?.turno.id ?? ocupaciones[0]?.turno.id ?? "";
  });
  const [error, setError] = useState<{ motivo: string; mensaje: string } | null>(null);

  const turnoElegido = ocupaciones.find((o) => o.turno.id === turnoId);
  const numeroPaso = paso === "MODALIDAD" ? 1 : paso === "TURNO" ? 2 : 3;

  // Un doble clic en «Confirmar reserva» se ignora: solo cuenta el primero.
  const { ejecutar: confirmarUnaVez, ocupado } = useAccionUnica(confirmar);

  function confirmar() {
    setError(null);
    const res = acciones.reservar(servicio.id, sesion, modalidad, turnoId);
    if (!res.ok) {
      setError({ motivo: res.motivo, mensaje: res.mensaje });
      return;
    }
    toast.success("Reserva confirmada", {
      description: `Código ${res.reserva.codigo}`,
    });
    alConfirmar();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" onClick={alVolver} className="-ml-2">
          <ArrowLeft aria-hidden />
          Volver al menú
        </Button>
        <span className="cifras text-nota font-semibold text-texto-suave">Paso {numeroPaso} de 3</span>
      </div>

      <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
        <div>
          <h2 className="font-display text-titulo font-bold text-texto">Reservar ración</h2>
          <p className="cifras text-cuerpo-sm text-texto-suave">
            {tituloServicio(servicio)} · {plural(contadores.disponibles, "disponible", "disponibles")}
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>No se pudo completar la reserva</AlertTitle>
            <AlertDescription className="flex flex-col gap-2">
              <p>{error.mensaje}</p>
              {error.motivo === "SIN_CUPO" && (
                <Button type="button" variant="outline" onClick={alIrAEspera}>
                  Ir a lista de espera
                </Button>
              )}
              {error.motivo === "YA_TIENE_RACION" && (
                <Button type="button" variant="outline" onClick={alConfirmar}>
                  Ver mi reserva
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        {paso === "MODALIDAD" && (
          <div className="flex flex-col gap-3">
            <p className="text-cuerpo-sm font-semibold text-texto">1. Elige la modalidad</p>
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Modalidad de consumo">
              {(
                [
                  {
                    valor: "COMEDOR" as const,
                    titulo: "Comer en el comedor",
                    detalle: "Atención en salón universitario",
                    Icono: Utensils,
                  },
                  {
                    valor: "LLEVAR" as const,
                    titulo: "Para llevar",
                    detalle: "Retiro rápido en ventanilla lateral",
                    Icono: Package,
                  },
                ] as const
              ).map(({ valor, titulo, detalle, Icono }) => {
                const activo = modalidad === valor;
                return (
                  <button
                    key={valor}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => setModalidad(valor)}
                    className={cn(
                      "flex min-h-16 w-full items-center gap-3 rounded-control border p-3.5 text-left transition-colors duration-150",
                      activo
                        ? "border-acento bg-acento-suave text-acento-fuerte"
                        : "border-linea bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    <Icono aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
                    <div className="min-w-0 flex-1">
                      <p className="text-cuerpo-sm font-semibold">{titulo}</p>
                      <p className="text-nota text-texto-suave">{detalle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-nota text-texto-suave">Ambas modalidades descuentan del mismo total de raciones.</p>
            <Button type="button" className="mt-1 w-full" onClick={() => setPaso("TURNO")}>
              Continuar al turno
            </Button>
          </div>
        )}

        {paso === "TURNO" && (
          <div className="flex flex-col gap-3">
            <p className="text-cuerpo-sm font-semibold text-texto">2. Elige tu turno</p>
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Turno de atención">
              {ocupaciones.map((item) => {
                const activo = turnoId === item.turno.id && !item.lleno;
                return (
                  <button
                    key={item.turno.id}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    disabled={item.lleno}
                    onClick={() => setTurnoId(item.turno.id)}
                    className={cn(
                      "flex min-h-14 w-full items-center justify-between gap-3 rounded-control border px-3.5 py-2.5 text-left transition-colors duration-150",
                      item.lleno
                        ? "cursor-not-allowed border-linea bg-hundida text-texto-suave opacity-60"
                        : activo
                          ? "border-acento bg-acento-suave text-acento-fuerte"
                          : "border-linea bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Clock aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                      <span className="cifras text-cuerpo-sm font-semibold">
                        {formatearHora(item.turno.inicio)} – {formatearHora(item.turno.fin)}
                      </span>
                    </div>
                    <span className="cifras text-nota font-semibold">
                      {item.lleno ? "Lleno" : `${plural(item.libres, "libre", "libres")} (${item.ocupacion}/${item.turno.capacidad})`}
                    </span>
                  </button>
                );
              })}
            </div>
            {(!turnoElegido || turnoElegido.lleno) && (
              <p className="text-nota text-texto-suave">Elige un turno con sitios libres para continuar.</p>
            )}
            <div className="mt-1 flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setPaso("MODALIDAD")}>
                Atrás
              </Button>
              <Button
                type="button"
                className="flex-1"
                disabled={!turnoElegido || turnoElegido.lleno}
                onClick={() => setPaso("RESUMEN")}
              >
                Revisar resumen
              </Button>
            </div>
          </div>
        )}

        {paso === "RESUMEN" && (
          <div className="flex flex-col gap-4">
            <p className="text-cuerpo-sm font-semibold text-texto">3. Revisa y confirma</p>
            <dl className="divide-y divide-linea rounded-control border border-linea bg-fondo px-4">
              <div className="flex justify-between gap-3 py-2.5 text-cuerpo-sm">
                <dt className="text-texto-suave">Estudiante</dt>
                <dd className="cifras text-right font-semibold text-texto">
                  {nombreEstudiante} ({sesion})
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5 text-cuerpo-sm">
                <dt className="text-texto-suave">Servicio</dt>
                <dd className="text-right font-semibold text-texto">{tituloServicio(servicio)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5 text-cuerpo-sm">
                <dt className="text-texto-suave">Modalidad</dt>
                <dd className="text-right font-semibold text-texto">{nombreModalidad(modalidad)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5 text-cuerpo-sm">
                <dt className="text-texto-suave">Turno</dt>
                <dd className="cifras text-right font-semibold text-texto">
                  {turnoElegido
                    ? `${formatearHora(turnoElegido.turno.inicio)} – ${formatearHora(turnoElegido.turno.fin)}`
                    : "—"}
                </dd>
              </div>
            </dl>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setPaso("TURNO")}>
                Cambiar turno
              </Button>
              <Button type="button" className="flex-1" disabled={ocupado} onClick={() => confirmarUnaVez()}>
                <CheckCircle2 aria-hidden />
                Confirmar reserva
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
