"use client";

import { useState } from "react";
import { toast } from "sonner";
import { MAX_CAPACIDAD_SERVICIO, MENSAJES, acciones, type Contadores, type Servicio } from "@/comedor/aplicacion";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { Input } from "@/compartido/ui/input";
import { Label } from "@/compartido/ui/label";
import { tituloServicio } from "./etiquetas";
import { plural } from "./plural";

type Props = {
  servicio: Servicio;
  contadores: Contadores;
  /** Sitios libres sumando todos los turnos: tope de raciones disponibles al ampliar. */
  libresEnTurnos: number;
};

const ATAJOS_AJUSTE = [-25, -10, 10, 25] as const;

function parsearCantidad(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^-?\d+$/.test(limpio)) return null;
  const n = Number.parseInt(limpio, 10);
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * Formulario de ajuste de capacidad con motivo obligatorio y bloqueo de cambios contradictorios.
 * Se monta con `key` por servicio: al cambiar de servicio no quedan errores ni textos del anterior.
 */
export function PanelAjusteCapacidad({ servicio, contadores, libresEnTurnos }: Props) {
  const [cantidadTexto, setCantidadTexto] = useState("10");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);

  const ajustarUnaVez = useAccionUnica(aplicarAjuste);

  const cantidad = parsearCantidad(cantidadTexto);
  const comprometidas = contadores.retenidas + contadores.entregadas;
  const margenTurnos = Math.max(0, libresEnTurnos - contadores.disponibles);
  // Tope del servicio: evita cifras enormes que congelarían las simulaciones.
  const margenTope = Math.max(0, MAX_CAPACIDAD_SERVICIO - contadores.capacidad);
  const margenAmpliacion = Math.min(margenTurnos, margenTope);

  let bloqueoCantidad: string | null = null;
  if (cantidad === null || cantidad === 0) {
    bloqueoCantidad = "Ingresa una cantidad entera distinta de cero (positiva o negativa).";
  } else if (contadores.disponibles + cantidad < 0) {
    bloqueoCantidad = `${MENSAJES.BAJO_LO_COMPROMETIDO} (máxima reducción posible: ${contadores.disponibles}).`;
  } else if (cantidad > 0 && cantidad > margenTope) {
    bloqueoCantidad = `La capacidad del servicio no puede pasar de ${MAX_CAPACIDAD_SERVICIO} raciones (ahora ${contadores.capacidad}; como máximo +${margenTope}).`;
  } else if (cantidad > 0 && cantidad > margenTurnos) {
    bloqueoCantidad =
      margenTurnos > 0
        ? `Los turnos solo tienen sitio para ${plural(margenTurnos, "ración", "raciones")} más. Amplía primero un turno.`
        : "Los turnos no tienen sitios libres para más raciones. Amplía primero un turno.";
  }

  const atajoBloqueado = (delta: number) =>
    delta < 0 ? contadores.disponibles + delta < 0 : delta > margenAmpliacion;
  const hayReduccionBloqueada = ATAJOS_AJUSTE.some((delta) => delta < 0 && atajoBloqueado(delta));
  const hayAmpliacionBloqueada = ATAJOS_AJUSTE.some((delta) => delta > 0 && atajoBloqueado(delta));
  const limitaElTope = margenTope < margenTurnos;

  function aplicarAjuste() {
    setError(null);
    if (bloqueoCantidad || cantidad === null) return;
    const res = acciones.ajustarCapacidad(servicio.id, cantidad, motivo);
    if (!res.ok) {
      setError(res.mensaje);
      toast.error(res.mensaje);
      return;
    }
    const signo = cantidad > 0 ? "+" : "";
    toast.success(`Capacidad ajustada (${signo}${plural(cantidad, "ración", "raciones")})`);
    setMotivo("");
  }

  function manejarEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    ajustarUnaVez.ejecutar();
  }

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-col gap-1">
        <h2 className="titulo-seccion text-subtitulo text-texto">Ajuste de capacidad</h2>
        <p className="cifras text-nota text-texto-suave">
          {tituloServicio(servicio)} · Comprometidas (retenidas + entregadas): {comprometidas} · Disponibles:{" "}
          {contadores.disponibles}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-nota font-semibold text-texto-suave">Atajos de variación</span>
        {/* Dos columnas en celular: dentro de la ventana de edición cuatro no caben a 390 px. */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ATAJOS_AJUSTE.map((delta) => {
            const deshabilitado = atajoBloqueado(delta);
            return (
              <Button
                key={delta}
                type="button"
                variant={cantidad === delta ? "default" : "outline"}
                disabled={deshabilitado}
                onClick={() => {
                  setError(null);
                  setCantidadTexto(String(delta));
                }}
                className="cifras px-3"
              >
                {delta > 0 ? `+${delta}` : delta}
              </Button>
            );
          })}
        </div>
        {hayReduccionBloqueada && (
          <p className="text-nota text-texto-suave">
            Las reducciones mayores a {contadores.disponibles} están deshabilitadas porque quedarían por debajo de lo
            reservado o entregado.
          </p>
        )}
        {hayAmpliacionBloqueada && (
          <p className="text-nota text-texto-suave">
            Las ampliaciones mayores a {margenAmpliacion} están deshabilitadas:{" "}
            {limitaElTope
              ? `la capacidad del servicio llega a su máximo de ${MAX_CAPACIDAD_SERVICIO} raciones.`
              : "los turnos no tienen más sitios libres."}
          </p>
        )}
      </div>

      <form onSubmit={manejarEnvio} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ajuste-cantidad" className="text-cuerpo-sm font-semibold">
            Variación de raciones (±)
          </Label>
          <Input
            id="ajuste-cantidad"
            type="number"
            step={1}
            min={-contadores.disponibles}
            max={margenTope}
            value={cantidadTexto}
            onChange={(e) => {
              setError(null);
              setCantidadTexto(e.target.value);
            }}
            aria-describedby="nota-tope-ajuste"
            className="cifras"
          />
          <p id="nota-tope-ajuste" className="text-nota text-texto-suave">
            La capacidad de un servicio llega como máximo a {MAX_CAPACIDAD_SERVICIO} raciones.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ajuste-motivo" className="text-cuerpo-sm font-semibold">
            Motivo del ajuste (obligatorio)
          </Label>
          <Input
            id="ajuste-motivo"
            value={motivo}
            onChange={(e) => {
              setError(null);
              setMotivo(e.target.value);
            }}
            placeholder="Ej. Lote adicional por evento académico"
            maxLength={120}
          />
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Ajuste rechazado</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {bloqueoCantidad && (
          <p
            id="explicacion-bloqueo-ajuste"
            className="rounded-control border border-ambar-borde bg-ambar-suave px-3 py-2 text-nota font-medium text-ambar-texto"
          >
            {bloqueoCantidad}
          </p>
        )}

        <Button
          type="submit"
          disabled={ajustarUnaVez.ocupado || Boolean(bloqueoCantidad)}
          aria-describedby={bloqueoCantidad ? "explicacion-bloqueo-ajuste" : undefined}
        >
          Aplicar ajuste
        </Button>
      </form>
    </section>
  );
}
