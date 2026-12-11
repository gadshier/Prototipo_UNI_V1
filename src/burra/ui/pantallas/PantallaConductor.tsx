"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  LogOut,
  Play,
  Radio,
  Route,
  TriangleAlert,
  User,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  BUS_DEMO_ID,
  acciones,
  almacen,
  selectores,
  useBurra,
} from "@/burra/aplicacion";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useAccionUnica, useAlmacenSincronizado } from "@/compartido/estado";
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
import { BloqueParaderosConductor } from "../componentes/BloqueParaderosConductor";
import { DialogoCerrarTurno } from "../componentes/DialogoCerrarTurno";
import { FlujoIniciarTurno } from "../componentes/FlujoIniciarTurno";
import {
  ETIQUETA_ESTADO_BUS,
  ETIQUETA_ESTADO_INCIDENCIA,
  ETIQUETA_SENTIDO,
  TONO_ESTADO_BUS,
  TONO_ESTADO_INCIDENCIA,
  colorRutaPorId,
  formatearHoraSimulada,
  formatearUltimaSenal,
  nombreRutaPorId,
} from "../componentes/presentacion";

/** Vista móvil del Conductor: turno activo (Unidad 03 por defecto), paraderos, cierre e inicio de turno. */
export function PantallaConductor() {
  const listo = useAlmacenSincronizado(almacen, { sincronizarVentanas: false });
  const flota = useBurra((e) => selectores.flota(e));
  const turno = useBurra((e) => selectores.turnoConductor(e));
  const incidenciasAbiertas = useBurra((e) =>
    selectores.incidencias(e, "ABIERTAS"),
  );
  const horaReloj = useBurra((e) => selectores.horaReloj(e));

  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [dialogoCierreAbierto, setDialogoCierreAbierto] = useState(false);
  const [iniciandoTurno, setIniciandoTurno] = useState(false);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);

  const busActivoId = turno.busId || BUS_DEMO_ID;

  // Un doble clic en «Confirmar» no debe reportar dos veces ni mostrar un error tras el éxito.
  const { ejecutar: confirmarReporte, ocupado: reportando } = useAccionUnica(() => {
    const res = acciones.reportarFalla(busActivoId);
    setDialogoAbierto(false);
    if (!res.ok) {
      setErrorReporte(res.mensaje);
      toast.error(res.mensaje, { id: "reporte-falla" });
      return;
    }
    setErrorReporte(null);
    toast.success("Falla reportada — Transporte fue avisado (simulación)", { id: "reporte-falla" });
  });

  if (!listo) return <CargandoDemo />;

  if (turno.estado === "CERRADO") {
    const cierre = turno.ultimoCierre;
    return (
      <div className="flex flex-1 flex-col gap-5 p-4">
        <header className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-titulo font-bold leading-tight text-texto">
              Cabina de conductor
            </h1>
            <p className="text-nota text-texto-suave">
              Unidad y conductor ficticios
            </p>
          </div>
          <span className="cifras shrink-0 text-nota text-texto-suave">
            Reloj simulado · {horaReloj}
          </span>
        </header>

        {iniciandoTurno ? (
          <FlujoIniciarTurno
            busInicialId={busActivoId}
            alCancelar={() => setIniciandoTurno(false)}
            alFinalizar={() => setIniciandoTurno(false)}
          />
        ) : (
          <>
            <section
              aria-label="Resumen de turno cerrado"
              className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck
                    aria-hidden
                    className="size-5 text-acento"
                    strokeWidth={1.75}
                  />
                  <h2 className="titulo-seccion text-subtitulo text-acento">
                    Resumen del turno
                  </h2>
                </div>
                <ChipEstado tono="gris" texto="Turno cerrado" />
              </div>

              {cierre ? (
                <dl className="space-y-2.5 border-t border-linea pt-4 text-cuerpo-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-texto-suave">Unidad</dt>
                    <dd className="cifras font-semibold text-texto">
                      Unidad {cierre.numeroUnidad}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-texto-suave">Ruta</dt>
                    <dd className="font-semibold text-texto">
                      {nombreRutaPorId(cierre.rutaId)} · {ETIQUETA_SENTIDO[cierre.sentido]}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-texto-suave">Horómetro</dt>
                    <dd className="cifras font-semibold text-texto">
                      {cierre.horometroInicial} h → {cierre.horometroFinal} h ({cierre.horasRecorridas} h)
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-texto-suave">Combustible</dt>
                    <dd className="cifras font-semibold text-texto">
                      {cierre.combustibleInicial} % → {cierre.combustibleFinal} %
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-texto-suave">Hora de cierre</dt>
                    <dd className="cifras font-semibold text-texto">
                      {formatearHoraSimulada(cierre.horaCierre)} (simulado)
                    </dd>
                  </div>
                  <div className="space-y-1 border-t border-linea pt-2.5">
                    <dt className="text-nota font-semibold text-texto-suave">
                      Novedades
                    </dt>
                    <dd className="text-cuerpo-sm text-texto">
                      {cierre.novedades || "Sin novedades registradas."}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-cuerpo-sm text-texto-suave">
                  No tienes un turno abierto. Inicia un nuevo turno eligiendo unidad, ruta y completando la lista de chequeo previa al viaje.
                </p>
              )}
            </section>

            <div className="mt-auto pt-2">
              <Button
                type="button"
                size="lg"
                onClick={() => setIniciandoTurno(true)}
                className="h-14 w-full text-subtitulo"
              >
                <Play aria-hidden className="size-5" strokeWidth={2} />
                Iniciar turno
              </Button>
            </div>
          </>
        )}
      </div>
    );
  }

  const bus = flota.find((b) => b.id === busActivoId) ?? flota.find((b) => b.id === BUS_DEMO_ID);
  if (!bus) {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>Unidad no encontrada</AlertTitle>
          <AlertDescription>
            Reinicia la demostración para recuperar la Unidad 03.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const estaAveriado = bus.estado === "AVERIADO";
  const puedeReportar = !estaAveriado && bus.viajeIniciado;
  const colorRuta = colorRutaPorId(bus.rutaId);
  const incidenciaActiva = incidenciasAbiertas.find(
    (i) => i.busId === bus.id && i.tipo === "AVERIA",
  );
  const busReemplazo = incidenciaActiva?.busReemplazoId
    ? flota.find((b) => b.id === incidenciaActiva.busReemplazoId)
    : undefined;

  const estadoPrincipalTexto = estaAveriado
    ? "Averiada"
    : bus.viajeIniciado && bus.estadoMostrado === "EN_RUTA"
      ? "Viaje en curso"
      : ETIQUETA_ESTADO_BUS[bus.estadoMostrado];

  return (
    <div className="flex flex-1 flex-col gap-5 p-4">
      <header className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-titulo font-bold leading-tight text-texto">
            Cabina de conductor
          </h1>
          <p className="text-nota text-texto-suave">
            Unidad y conductor ficticios
          </p>
        </div>
        <span className="cifras shrink-0 text-nota text-texto-suave">
          Reloj simulado · {horaReloj}
        </span>
      </header>

      {/* Tarjeta principal de la unidad asignada */}
      <section
        aria-label="Unidad asignada"
        className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-nota font-semibold text-texto-suave">
              Unidad asignada
            </p>
            <p className="cifras font-display text-cifra font-semibold text-texto">
              Unidad {bus.numeroUnidad}
            </p>
          </div>
          <ChipEstado
            tono={TONO_ESTADO_BUS[bus.estadoMostrado]}
            texto={estadoPrincipalTexto}
          />
        </div>

        <dl className="space-y-2.5 border-t border-linea pt-4 text-cuerpo-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-texto-suave">
              <Route aria-hidden className="size-4" strokeWidth={1.75} />
              Ruta
            </dt>
            <dd className="flex items-center gap-2 font-semibold text-texto">
              {colorRuta && (
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: colorRuta }}
                />
              )}
              {bus.nombreRuta}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-texto-suave">Sentido</dt>
            <dd className="font-semibold text-texto">
              {ETIQUETA_SENTIDO[bus.sentido]}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-texto-suave">
              <User aria-hidden className="size-4" strokeWidth={1.75} />
              Conductor (ficticio)
            </dt>
            <dd className="font-semibold text-texto">{bus.conductor}</dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-texto-suave">
              <Radio aria-hidden className="size-4" strokeWidth={1.75} />
              Última señal
            </dt>
            <dd className="cifras text-nota font-semibold text-texto-suave">
              {formatearUltimaSenal(bus.segundosDesdeSenal)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Estado tras reportar falla (o si la unidad ya estaba averiada) */}
      {estaAveriado && (
        <Alert className="border-rojo-borde bg-rojo-suave/50 text-texto">
          <CheckCircle2 aria-hidden className="text-rojo-texto" />
          <AlertTitle className="line-clamp-none font-semibold text-rojo-texto">
            Falla reportada — Transporte fue avisado (simulación)
          </AlertTitle>
          <AlertDescription className="space-y-2 text-texto">
            <p>
              La Unidad {bus.numeroUnidad} figura como averiada y los
              estudiantes de {bus.nombreRuta} ya ven el aviso urgente en su
              pantalla.
            </p>
            {incidenciaActiva && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <ChipEstado
                  tono={TONO_ESTADO_INCIDENCIA[incidenciaActiva.estado]}
                  texto={`Incidencia: ${ETIQUETA_ESTADO_INCIDENCIA[incidenciaActiva.estado]}`}
                />
                {busReemplazo && (
                  <span className="text-nota font-semibold text-acento-fuerte">
                    Reemplazo asignado: Unidad {busReemplazo.numeroUnidad}
                  </span>
                )}
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {errorReporte && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle className="line-clamp-none">No se pudo registrar el reporte</AlertTitle>
          <AlertDescription>{errorReporte}</AlertDescription>
        </Alert>
      )}

      {/* Bloque Paraderos con resumen de espera y respuestas rápidas */}
      <BloqueParaderosConductor
        busId={bus.id}
        rutaId={bus.rutaId}
        deshabilitado={estaAveriado}
      />

      {/* Botón principal muy grande para reportar falla + acción secundaria Cerrar turno */}
      <div className="mt-auto space-y-2.5 pt-2">
        <Button
          type="button"
          variant="destructive"
          size="lg"
          disabled={!puedeReportar}
          onClick={() => {
            setErrorReporte(null);
            setDialogoAbierto(true);
          }}
          className="h-16 w-full text-subtitulo"
        >
          <TriangleAlert aria-hidden className="size-6" strokeWidth={2} />
          Reportar falla
        </Button>

        {!puedeReportar && (
          <p className="text-center text-nota text-texto-suave">
            {estaAveriado
              ? `La falla de la Unidad ${bus.numeroUnidad} ya fue reportada. Espera a que Transporte resuelva la incidencia o reinicia la demo.`
              : "No hay un viaje en curso en esta unidad para reportar una falla."}
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => setDialogoCierreAbierto(true)}
          className="w-full"
        >
          <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
          Cerrar turno
        </Button>
      </div>

      {/* Diálogo de confirmación de reporte de falla */}
      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Confirmar reporte de falla</DialogTitle>
            <DialogDescription>
              Vas a reportar una falla mecánica en la Unidad {bus.numeroUnidad} (
              {bus.nombreRuta}). La unidad pasará a estado Averiada, se abrirá
              una incidencia urgente para Transporte y se publicará un aviso en
              la vista de estudiantes (simulación).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogoAbierto(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={reportando}
              onClick={() => confirmarReporte()}
            >
              Confirmar reporte de falla
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo de cierre de turno */}
      <DialogoCerrarTurno
        abierto={dialogoCierreAbierto}
        alCambiarAbierto={setDialogoCierreAbierto}
        turno={turno}
        numeroUnidad={bus.numeroUnidad}
      />
    </div>
  );
}
