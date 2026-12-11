"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  OPCIONES_COMBUSTIBLE,
  RUTAS,
  acciones,
  crearChequeoInicial,
  evaluarChequeo,
  selectores,
  useBurra,
  type ItemChequeo,
  type Sentido,
} from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { cn } from "@/compartido/utilidades/cn";
import { ETIQUETA_SENTIDO } from "./presentacion";

type Props = {
  busInicialId: string;
  alCancelar: () => void;
  alFinalizar: () => void;
};

/** Flujo paso a paso para iniciar turno: unidad, ruta y sentido, horómetro/combustible y checklist. */
export function FlujoIniciarTurno({
  busInicialId,
  alCancelar,
  alFinalizar,
}: Props) {
  const flota = useBurra((e) => selectores.flota(e));
  const resumenFlota = useBurra((e) => selectores.flotaMantenimiento(e));

  const busDisponibleInicial =
    flota.find((b) => b.id === busInicialId && b.estado !== "AVERIADO") ??
    flota.find((b) => b.estado !== "AVERIADO") ??
    flota[0];

  const horometroDe = (idBus: string) =>
    resumenFlota.filas.find((f) => f.busId === idBus)?.horometro ?? 1000;

  const [paso, setPaso] = useState<1 | 2 | 3 | 4>(1);
  const [busId, setBusId] = useState<string>(busDisponibleInicial?.id ?? "u03");
  const [rutaId, setRutaId] = useState<string>(
    busDisponibleInicial?.rutaId ?? RUTAS[0].id,
  );
  const [sentido, setSentido] = useState<Sentido>(
    busDisponibleInicial?.sentido ?? "HACIA_UNI",
  );
  const [horometroTexto, setHorometroTexto] = useState<string>(
    String(horometroDe(busDisponibleInicial?.id ?? "u03")),
  );
  const [combustible, setCombustible] = useState<number>(75);
  const [chequeo, setChequeo] = useState<ItemChequeo[]>(() =>
    crearChequeoInicial("PENDIENTE"),
  );
  const [errorPaso, setErrorPaso] = useState<string | null>(null);

  const busElegido = flota.find((b) => b.id === busId);
  const horometroMinimo = horometroDe(busId);
  const evalChequeo = evaluarChequeo(chequeo);

  const alElegirBus = (id: string) => {
    const elegido = flota.find((b) => b.id === id);
    if (!elegido || elegido.estado === "AVERIADO") return;
    setBusId(id);
    setRutaId(elegido.rutaId);
    setSentido(elegido.sentido);
    setHorometroTexto(String(horometroDe(id)));
    setErrorPaso(null);
  };

  const alMarcarItem = (id: string, estado: "OK" | "OBSERVADO") => {
    setChequeo((prev) =>
      prev.map((item) => (item.id === id ? { ...item, estado } : item)),
    );
    setErrorPaso(null);
  };

  const alCambiarNota = (id: string, nota: string) => {
    setChequeo((prev) =>
      prev.map((item) => (item.id === id ? { ...item, nota } : item)),
    );
  };

  const marcarTodoOk = () => {
    setChequeo((prev) => prev.map((item) => ({ ...item, estado: "OK", nota: "" })));
    setErrorPaso(null);
  };

  const avanzarPaso = () => {
    if (paso === 1) {
      if (!busElegido || busElegido.estado === "AVERIADO") {
        setErrorPaso("Elige una unidad disponible para continuar.");
        return;
      }
      setErrorPaso(null);
      setPaso(2);
      return;
    }
    if (paso === 2) {
      setErrorPaso(null);
      setPaso(3);
      return;
    }
    if (paso === 3) {
      const valor = Number.parseFloat(horometroTexto.replace(",", "."));
      if (!Number.isFinite(valor) || valor < horometroMinimo) {
        setErrorPaso(
          `El horómetro inicial no puede ser menor al último registrado (${horometroMinimo} h).`,
        );
        return;
      }
      setErrorPaso(null);
      setPaso(4);
    }
  };

  const { ejecutar: confirmarInicio, ocupado: iniciando } = useAccionUnica(() => {
    const valor = Number.parseFloat(horometroTexto.replace(",", "."));
    const res = acciones.iniciarTurno({
      busId,
      rutaId,
      sentido,
      horometroInicial: valor,
      combustibleInicial: combustible,
      chequeo,
    });
    if (!res.ok) {
      setErrorPaso(res.mensaje);
      return;
    }
    toast.success(`Turno iniciado · Unidad ${busElegido?.numeroUnidad ?? ""}`, {
      id: "iniciar-turno",
    });
    alFinalizar();
  });

  const { ejecutar: avisarBloqueo, ocupado: avisando } = useAccionUnica(() => {
    const res = acciones.bloquearUnidadPorChequeo(busId, chequeo);
    if (!res.ok) {
      setErrorPaso(res.mensaje);
      return;
    }
    toast.error("Unidad bloqueada: avisa a Transporte", {
      id: "bloqueo-chequeo",
      description: `Se registró la incidencia en Transporte para la Unidad ${busElegido?.numeroUnidad ?? ""}.`,
    });
    alCancelar();
  });

  return (
    <section
      aria-label="Iniciar turno del conductor"
      className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="titulo-seccion text-subtitulo text-acento">
            Iniciar turno
          </h2>
          <span className="cifras text-nota font-semibold text-texto-suave">
            Paso {paso} de 4
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-hundida">
          <div
            className="h-full bg-acento transition-[width] duration-200"
            style={{ width: `${(paso / 4) * 100}%` }}
          />
        </div>
      </div>

      {/* Paso 1: Elegir unidad */}
      {paso === 1 && (
        <div className="space-y-2.5">
          <p className="text-cuerpo-sm font-semibold text-texto">
            1. Elige la unidad
          </p>
          <div className="space-y-2">
            {flota.map((b) => {
              const averiada = b.estado === "AVERIADO";
              const activa = b.id === busId;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={averiada}
                  aria-pressed={activa}
                  onClick={() => alElegirBus(b.id)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-2 rounded-control border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-acento",
                    averiada
                      ? "cursor-not-allowed border-linea bg-hundida text-texto-suave opacity-70"
                      : activa
                        ? "border-acento bg-acento-suave text-acento-fuerte"
                        : "border-linea bg-superficie text-texto hover:bg-hundida",
                  )}
                >
                  <span className="min-w-0">
                    <span className="cifras block text-cuerpo-sm font-semibold">
                      Unidad {b.numeroUnidad}
                      {b.tipo === "MINIBUS" ? " (Minibús)" : ""}
                    </span>
                    <span className="cifras block text-nota text-texto-suave">
                      {b.nombreRuta} · {horometroDe(b.id)} h
                    </span>
                  </span>
                  {averiada && (
                    <ChipEstado tono="rojo" texto="Averiada" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Paso 2: Ruta y sentido */}
      {paso === 2 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-cuerpo-sm font-semibold text-texto">
              2. Elige ruta y sentido
            </p>
            <div className="grid grid-cols-2 gap-2">
              {RUTAS.map((r) => {
                const activa = r.id === rutaId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={activa}
                    onClick={() => setRutaId(r.id)}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-control border px-3 py-2 text-left text-nota font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-acento",
                      activa
                        ? "border-acento bg-acento-suave text-acento-fuerte"
                        : "border-linea bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    <span>{r.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-nota font-semibold text-texto-suave">Sentido</p>
            <div className="grid grid-cols-2 gap-2">
              {(["HACIA_UNI", "RETORNO"] as const).map((s) => {
                const activo = sentido === s;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setSentido(s)}
                    className={cn(
                      "min-h-11 rounded-control border px-3 py-2 text-cuerpo-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-acento",
                      activo
                        ? "border-acento bg-acento-suave text-acento-fuerte"
                        : "border-linea bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    {ETIQUETA_SENTIDO[s]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Paso 3: Horómetro inicial y combustible */}
      {paso === 3 && (
        <div className="space-y-4">
          <p className="text-cuerpo-sm font-semibold text-texto">
            3. Horómetro inicial y combustible
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="horometro-inicial">Horómetro inicial (h)</Label>
            <Input
              id="horometro-inicial"
              type="number"
              step="0.1"
              min={horometroMinimo}
              value={horometroTexto}
              onChange={(e) => setHorometroTexto(e.target.value)}
              className="cifras"
            />
            <p className="cifras text-nota text-texto-suave">
              Último horómetro registrado: {horometroMinimo} h
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-cuerpo-sm font-semibold text-texto">
              Nivel de combustible
            </p>
            <div className="grid grid-cols-2 gap-2">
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
        </div>
      )}

      {/* Paso 4: Lista de chequeo previa al viaje */}
      {paso === 4 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-cuerpo-sm font-semibold text-texto">
              4. Lista de chequeo previa al viaje
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={marcarTodoOk}
            >
              <CheckCheck aria-hidden className="size-4" strokeWidth={1.75} />
              Todo OK
            </Button>
          </div>

          <ul className="space-y-2.5">
            {chequeo.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "space-y-2 rounded-control border p-3",
                  item.estado === "OBSERVADO" && item.critico
                    ? "border-rojo-borde bg-rojo-suave/40"
                    : item.estado === "OBSERVADO"
                      ? "border-ambar-borde bg-ambar-suave/30"
                      : "border-linea bg-fondo",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-cuerpo-sm font-semibold text-texto">
                    {item.etiqueta}
                  </span>
                  {item.critico && (
                    <span className="rounded-sm border border-rojo-borde bg-rojo-suave px-1.5 py-0.5 text-nota font-semibold text-rojo-texto">
                      Crítico
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={item.estado === "OK"}
                    onClick={() => alMarcarItem(item.id, "OK")}
                    className={cn(
                      "flex min-h-11 items-center justify-center gap-1.5 rounded-control border px-3 py-2 text-nota font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-acento",
                      item.estado === "OK"
                        ? "border-verde-borde bg-verde-suave text-verde-texto"
                        : "border-linea-fuerte bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    <CheckCircle2 aria-hidden className="size-4" strokeWidth={1.75} />
                    OK
                  </button>
                  <button
                    type="button"
                    aria-pressed={item.estado === "OBSERVADO"}
                    onClick={() => alMarcarItem(item.id, "OBSERVADO")}
                    className={cn(
                      "flex min-h-11 items-center justify-center gap-1.5 rounded-control border px-3 py-2 text-nota font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-acento",
                      item.estado === "OBSERVADO"
                        ? item.critico
                          ? "border-rojo-borde bg-rojo-suave text-rojo-texto"
                          : "border-ambar-borde bg-ambar-suave text-ambar-texto"
                        : "border-linea-fuerte bg-superficie text-texto hover:bg-hundida",
                    )}
                  >
                    <TriangleAlert aria-hidden className="size-4" strokeWidth={1.75} />
                    Observado
                  </button>
                </div>

                {item.estado === "OBSERVADO" && (
                  <Input
                    aria-label={`Nota sobre ${item.etiqueta}`}
                    placeholder="Detalle breve de la observación"
                    value={item.nota}
                    onChange={(e) => alCambiarNota(item.id, e.target.value)}
                  />
                )}
              </li>
            ))}
          </ul>

          {evalChequeo.bloqueada && (
            <Alert variant="destructive" className="border-rojo-borde bg-rojo-suave text-rojo-texto">
              <ShieldAlert aria-hidden className="text-rojo-texto" />
              <AlertTitle className="line-clamp-none font-semibold text-rojo-texto">
                Unidad bloqueada: avisa a Transporte
              </AlertTitle>
              <AlertDescription className="space-y-2.5 text-texto">
                <p>
                  Se observó un ítem crítico (
                  {evalChequeo.criticosObservados.map((i) => i.etiqueta).join(", ")}
                  ). No puedes iniciar el turno con esta unidad.
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={avisando}
                  onClick={() => avisarBloqueo()}
                >
                  Registrar bloqueo y avisar a Transporte
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {errorPaso && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertDescription>{errorPaso}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-linea pt-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setErrorPaso(null);
            if (paso === 1) alCancelar();
            else setPaso((p) => (p - 1) as 1 | 2 | 3);
          }}
        >
          <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
          {paso === 1 ? "Cancelar" : "Atrás"}
        </Button>

        {paso < 4 ? (
          <Button type="button" onClick={avanzarPaso}>
            Siguiente
            <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
          </Button>
        ) : (
          <Button
            type="button"
            disabled={!evalChequeo.completo || evalChequeo.bloqueada || iniciando}
            onClick={() => confirmarInicio()}
          >
            Iniciar turno
          </Button>
        )}
      </div>
    </section>
  );
}
