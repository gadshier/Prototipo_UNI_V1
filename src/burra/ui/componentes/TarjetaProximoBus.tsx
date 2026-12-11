"use client";

import { Clock, MapPin, Navigation, Star, UserCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  acciones,
  formatearEta,
  selectores,
  useBurra,
  type BusEnMapa,
  type ProximoBus,
  type Ruta,
  type Sentido,
  type TipoAvisoParadero,
} from "@/burra/aplicacion";
import { ChipEstado, type TonoEstado } from "@/compartido/componentes/ChipEstado";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Label } from "@/compartido/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/compartido/ui/select";
import { cn } from "@/compartido/utilidades/cn";
import { ETIQUETA_SENTIDO } from "./presentacion";

type Props = {
  ruta: Ruta;
  paraderoId: string;
  favoritoId: string | null;
  sentido: Sentido;
  proximo: ProximoBus;
  busProximo: BusEnMapa | null;
  rutaCancelada: boolean;
};

// Referencia estable: un arreglo nuevo en cada render haría que `useBurra` entre en bucle.
const SIN_ETAS: { paradero: Ruta["paraderos"][number]; segundos: number | null }[] = [];

function estadoTarjeta(proximo: ProximoBus): { tono: TonoEstado; texto: string } {
  switch (proximo.tipo) {
    case "EN_CAMINO":
      return { tono: "verde", texto: "Bus en camino" };
    case "RETRASADO":
      return { tono: "ambar", texto: "Bus retrasado" };
    case "YA_PASO":
      return { tono: "gris", texto: "Ya pasó" };
    case "SIN_SERVICIO":
      return { tono: "rojo", texto: "Sin servicio" };
  }
}

/** Tarjeta inferior «Mi próximo bus» en la pestaña Mapa del estudiante. */
export function TarjetaProximoBus({
  ruta,
  paraderoId,
  favoritoId,
  sentido,
  proximo,
  busProximo,
  rutaCancelada,
}: Props) {
  const idBusParaEtas = busProximo?.id ?? null;
  const etasParaderos = useBurra((e) =>
    idBusParaEtas ? selectores.etaPorParadero(e, idBusParaEtas) : SIN_ETAS,
  );
  const avisoParadero = useBurra((e) => selectores.avisoParadero(e));

  // La lista tiene alto fijo: se desplaza (solo dentro de ella, sin mover la página)
  // para que el paradero elegido quede a la vista al abrir o al cambiar de paradero.
  const listaRef = useRef<HTMLUListElement | null>(null);
  const hayLista = etasParaderos.length > 0;
  useEffect(() => {
    const lista = listaRef.current;
    if (!lista) return;
    const fila = lista.querySelector<HTMLElement>("[data-paradero-elegido='true']");
    if (!fila) return;
    lista.scrollTop = Math.max(0, fila.offsetTop - lista.clientHeight / 2 + fila.offsetHeight / 2);
  }, [paraderoId, idBusParaEtas, hayLista]);

  const esFavorito = favoritoId === paraderoId;
  const chip = estadoTarjeta(proximo);
  const paraderoActual =
    ruta.paraderos.find((p) => p.id === paraderoId) ?? ruta.paraderos[0];

  const alCambiarParadero = (nuevoId: string) => {
    const res = acciones.seleccionarParadero(nuevoId);
    if (!res.ok) {
      toast.error(res.mensaje);
    }
  };

  const alAlternarFavorito = () => {
    acciones.alternarFavorito();
    if (esFavorito) {
      toast("Paradero quitado de favoritos");
    } else {
      toast.success("Paradero guardado como favorito", {
        description: paraderoActual?.nombre,
      });
    }
  };
  // El doble clic no debe guardar y quitar el favorito en el mismo gesto.
  const favorito = useAccionUnica(alAlternarFavorito);

  const avisoEnEsteParadero =
    avisoParadero !== null &&
    avisoParadero.rutaId === ruta.id &&
    avisoParadero.paraderoId === paraderoId
      ? avisoParadero.tipo
      : null;

  const alMarcarParadero = (tipo: TipoAvisoParadero) => {
    const res = acciones.marcarAvisoParadero(ruta.id, paraderoId, tipo);
    if (!res.ok) {
      toast.error(res.mensaje, { id: "aviso-paradero" });
      return;
    }
    if (res.avisoParadero === null) {
      toast("Aviso de paradero quitado", { id: "aviso-paradero" });
    } else {
      const etiqueta =
        tipo === "EN_PARADERO" ? "Estoy en el paradero" : "Estoy llegando";
      toast.success(`Aviso enviado: ${etiqueta}`, {
        id: "aviso-paradero",
        description: `${paraderoActual?.nombre} (simulación)`,
      });
    }
  };

  const alQuitarAvisoParadero = () => {
    acciones.marcarAvisoParadero(ruta.id, paraderoId, null);
    toast("Aviso de paradero quitado", { id: "aviso-paradero" });
  };

  return (
    <section
      aria-labelledby="titulo-mi-proximo-bus"
      className="space-y-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="titulo-mi-proximo-bus"
          className="titulo-seccion text-subtitulo text-acento"
        >
          Mi próximo bus
        </h2>
        <ChipEstado tono={chip.tono} texto={chip.texto} />
      </div>

      {/* Dato grande de ETA y resumen del bus */}
      <div className="space-y-1.5 border-b border-linea pb-4">
        {proximo.tipo === "EN_CAMINO" || proximo.tipo === "RETRASADO" ? (
          <>
            <p
              data-testid="eta-principal"
              className={cn(
                "cifras font-display text-cifra font-semibold",
                proximo.tipo === "RETRASADO"
                  ? "text-ambar-texto"
                  : "text-acento",
              )}
            >
              {formatearEta(proximo.segundos)}
            </p>
            <p className="text-cuerpo-sm font-semibold text-texto">
              Unidad {busProximo?.numeroUnidad ?? "—"} · {ruta.nombre} ·{" "}
              {ETIQUETA_SENTIDO[sentido]}
            </p>
          </>
        ) : proximo.tipo === "YA_PASO" ? (
          <>
            <p
              data-testid="eta-principal"
              className="font-display text-titulo font-bold text-texto"
            >
              Ya pasó por tu paradero
            </p>
            <p className="text-cuerpo-sm text-texto-suave">
              Las unidades en ruta de {ruta.nombre} ya superaron{" "}
              {paraderoActual?.nombre}. El recorrido reinicia al completar la
              vuelta (simulación).
            </p>
          </>
        ) : (
          <>
            <p
              data-testid="eta-principal"
              className="font-display text-titulo font-bold text-rojo-texto"
            >
              Sin servicio disponible
            </p>
            <p className="text-cuerpo-sm text-texto-suave">
              {rutaCancelada
                ? `La ruta ${ruta.nombre} está cancelada temporalmente.`
                : `No hay unidades activas transmitiendo en ${ruta.nombre}.`}
            </p>
          </>
        )}
      </div>

      {/* Selector de paradero y botón de favorito */}
      <div className="space-y-2">
        <Label
          htmlFor="selector-paradero-estudiante"
          className="text-cuerpo-sm font-semibold text-texto"
        >
          Tu paradero
        </Label>
        <div className="flex flex-col items-start gap-2">
          <Select value={paraderoId} onValueChange={alCambiarParadero}>
            <SelectTrigger
              id="selector-paradero-estudiante"
              aria-label="Elegir paradero"
              className="w-full bg-superficie"
            >
              <SelectValue placeholder="Elegir paradero" />
            </SelectTrigger>
            <SelectContent>
              {ruta.paraderos.map((paradero) => (
                <SelectItem key={paradero.id} value={paradero.id}>
                  {paradero.nombre}
                  {favoritoId === paradero.id ? " (Favorito)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant={esFavorito ? "secondary" : "outline"}
            onClick={() => favorito.ejecutar()}
            aria-pressed={esFavorito}
            aria-label={esFavorito ? "Quitar paradero de favoritos" : "Guardar paradero como favorito"}
            className="shrink-0"
          >
            <Star
              aria-hidden
              className={cn(
                "size-4",
                esFavorito && "fill-acento text-acento",
              )}
              strokeWidth={1.75}
            />
            {esFavorito ? "Paradero favorito" : "Guardar paradero"}
          </Button>
        </div>

        {/* Avisos de paradero de un toque, sin chat */}
        <div className="space-y-2 border-t border-linea pt-3">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="text-nota font-semibold text-texto">
              Aviso al conductor en {paraderoActual?.nombre}
            </p>
            <span className="text-nota text-texto-suave">Sin chat</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={avisoEnEsteParadero === "EN_PARADERO" ? "default" : "outline"}
              aria-pressed={avisoEnEsteParadero === "EN_PARADERO"}
              onClick={() => alMarcarParadero("EN_PARADERO")}
              className="h-auto min-h-11 px-2.5 py-2 text-nota leading-snug whitespace-normal"
            >
              <UserCheck aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
              <span>Estoy en el paradero</span>
            </Button>
            <Button
              type="button"
              variant={avisoEnEsteParadero === "LLEGANDO" ? "default" : "outline"}
              aria-pressed={avisoEnEsteParadero === "LLEGANDO"}
              onClick={() => alMarcarParadero("LLEGANDO")}
              className="h-auto min-h-11 px-2.5 py-2 text-nota leading-snug whitespace-normal"
            >
              <Navigation aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
              <span>Estoy llegando</span>
            </Button>
          </div>
          {avisoEnEsteParadero && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-acento-suave px-3 py-2 text-nota text-acento-fuerte">
              <span>
                Aviso activo:{" "}
                <strong>
                  {avisoEnEsteParadero === "EN_PARADERO"
                    ? "Estoy en el paradero"
                    : "Estoy llegando"}
                </strong>
              </span>
              <button
                type="button"
                onClick={alQuitarAvisoParadero}
                className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-acento"
              >
                Quitar
              </button>
            </div>
          )}
          {avisoParadero !== null && avisoEnEsteParadero === null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-hundida px-3 py-2 text-nota text-texto-suave">
              <span>Tienes un aviso activo en otro paradero</span>
              <button
                type="button"
                onClick={alQuitarAvisoParadero}
                className="font-semibold text-acento underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-acento"
              >
                Quitar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Lista de próximos paraderos con su ETA */}
      {etasParaderos.length > 0 &&
        (proximo.tipo === "EN_CAMINO" || proximo.tipo === "RETRASADO") && (
          <div className="space-y-2 pt-1">
            <p
              id="titulo-proximos-paraderos"
              className="text-cuerpo-sm font-semibold text-texto"
            >
              Próximos paraderos de Unidad {busProximo?.numeroUnidad}
            </p>
            {/* Alto fijo con barra propia: la lista no empuja el resto de la pantalla.
                Es enfocable para poder desplazarla con el teclado. */}
            <ul
              ref={listaRef}
              tabIndex={0}
              aria-labelledby="titulo-proximos-paraderos"
              data-lista-proximos-paraderos
              className="relative max-h-56 divide-y divide-linea overflow-y-auto overscroll-contain rounded-control border border-linea bg-fondo [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
            >
              {etasParaderos.map(({ paradero, segundos }) => {
                const esSeleccionado = paradero.id === paraderoId;
                return (
                  <li
                    key={paradero.id}
                    data-paradero-elegido={esSeleccionado ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-cuerpo-sm",
                      esSeleccionado && "bg-acento-suave font-semibold text-acento-fuerte",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <MapPin
                        aria-hidden
                        className="size-4 shrink-0 text-texto-suave"
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{paradero.nombre}</span>
                    </span>
                    <span className="cifras shrink-0 text-nota font-semibold">
                      {segundos === null ? (
                        <span className="text-texto-suave">Ya pasó</span>
                      ) : (
                        formatearEta(segundos)
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

      <p className="flex items-start gap-2 rounded-control bg-hundida px-3 py-2 text-nota text-texto-suave">
        <Clock aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        <span>ETA de demostración; no representa tráfico ni ubicación reales</span>
      </p>
    </section>
  );
}
