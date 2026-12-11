"use client";

import { X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, type RefObject } from "react";
import { formatearEta, type BusEnMapa, type Paradero } from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { Button } from "@/compartido/ui/button";
import {
  ETIQUETA_ESTADO_BUS,
  ETIQUETA_SENTIDO,
  TONO_ESTADO_BUS,
  formatearUltimaSenal,
} from "./presentacion";

export type EtaParadero = { paradero: Paradero; segundos: number | null };

type Props = {
  bus: BusEnMapa;
  /** Tiempos estimados de la unidad por paradero, en su sentido de viaje. */
  etas: EtaParadero[];
  rutaCancelada: boolean;
  /** En Transporte se muestra también la última señal; el estudiante ve una ventana más baja. */
  conUltimaSenal?: boolean;
  /** Contenedor del mapa: la ventana nunca sale de él. */
  contenedorRef: RefObject<HTMLDivElement | null>;
  /** Se abrió con el teclado: el foco entra en la ventana. */
  enfocarAlAbrirRef: RefObject<boolean>;
  /** Cambia con cada apertura por teclado (aunque sea la misma unidad). */
  claveEnfoqueTeclado?: number;
  alCerrar: () => void;
};

const MARGEN = 6;
const SEPARACION = 8;

type Caja = { x: number; y: number; ancho: number; alto: number };
/** Zona que conviene no tapar; `peso` dice cuánto importa: «Acercar»/«Alejar» y la unidad, casi nunca. */
export type ZonaReservada = Caja & { peso: number };

const PESO_UNIDAD = 1000;
const PESO_ZOOM = 2000;
const PESO_BOTON = 30;
/** El crédito del mapa solo desempata: no justifica alejar la ventana de la unidad. */
const PESO_CREDITO = 0.05;
/** Castigo por cada píxel que la ventana se separa de la unidad más allá de SEPARACION. */
const PESO_LEJANIA = 10;

function solape(a: Caja, b: Caja): number {
  const w = Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.alto, b.y + b.alto) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Distancia entre dos cajas (0 si se tocan o se solapan). */
function separacion(a: Caja, b: Caja): number {
  const dx = Math.max(0, b.x - (a.x + a.ancho), a.x - (b.x + b.ancho));
  const dy = Math.max(0, b.y - (a.y + a.alto), a.y - (b.y + b.alto));
  return Math.hypot(dx, dy);
}

function relativa(r: DOMRect, base: DOMRect): Caja {
  return { x: r.left - base.left, y: r.top - base.top, ancho: r.width, alto: r.height };
}

/** Marcador de la unidad dentro del mapa (lo crea `CapaBusesLeaflet`). */
function buscarMarcador(contenedor: HTMLElement, busId: string): HTMLElement | null {
  return contenedor.querySelector<HTMLElement>(
    `.burra-marcador-bus[data-bus-id="${CSS.escape(busId)}"]`,
  );
}

/**
 * Elige dónde poner la ventana: encima o debajo de la unidad, dentro del mapa y sin
 * tapar los controles «Acercar»/«Alejar», «Ver ruta completa», el crédito del mapa
 * ni la propia unidad (si no hay sitio, se elige el lugar que menos tapa).
 */
export function colocarVentanaBus(
  etiqueta: Caja,
  ventana: { ancho: number; alto: number },
  mapa: { ancho: number; alto: number },
  reservadas: ZonaReservada[],
): { x: number; y: number } {
  const maxX = Math.max(MARGEN, mapa.ancho - ventana.ancho - MARGEN);
  const maxY = Math.max(MARGEN, mapa.alto - ventana.alto - MARGEN);
  const ajustar = (x: number, y: number) => ({
    x: Math.min(Math.max(x, MARGEN), maxX),
    y: Math.min(Math.max(y, MARGEN), maxY),
  });
  const centroX = etiqueta.x + etiqueta.ancho / 2 - ventana.ancho / 2;
  const bases = [
    { x: centroX, y: etiqueta.y - SEPARACION - ventana.alto },
    { x: centroX, y: etiqueta.y + etiqueta.alto + SEPARACION },
  ];
  const candidatos: { x: number; y: number }[] = [];
  for (const b of bases) {
    candidatos.push(ajustar(b.x, b.y));
    for (const r of reservadas) {
      candidatos.push(ajustar(r.x + r.ancho + MARGEN, b.y));
      candidatos.push(ajustar(r.x - ventana.ancho - MARGEN, b.y));
      candidatos.push(ajustar(b.x, r.y + r.alto + MARGEN));
    }
  }
  // La unidad con 4 px de aire: la ventana no debe ni rozar la etiqueta.
  const holgura = { x: etiqueta.x - 4, y: etiqueta.y - 4, ancho: etiqueta.ancho + 8, alto: etiqueta.alto + 8 };
  let mejor = candidatos[0];
  let menor = Infinity;
  for (const c of candidatos) {
    const caja = { ...c, ...ventana };
    let puntaje = solape(caja, holgura) * PESO_UNIDAD;
    for (const r of reservadas) puntaje += solape(caja, r) * r.peso;
    puntaje += Math.max(0, separacion(caja, etiqueta) - SEPARACION) * PESO_LEJANIA;
    puntaje += Math.hypot(c.x - bases[0].x, c.y - bases[0].y) * 0.01;
    if (puntaje < menor) {
      menor = puntaje;
      mejor = c;
    }
  }
  return mejor;
}

/** Próximo paradero y tiempo estimado, o el motivo por el que no hay estimación. */
function proximaParada(
  bus: BusEnMapa,
  etas: EtaParadero[],
  rutaCancelada: boolean,
): { paradero: string; tiempo: string } {
  const siguiente = etas.find((e) => e.segundos !== null);
  if (siguiente && siguiente.segundos !== null) {
    return { paradero: siguiente.paradero.nombre, tiempo: formatearEta(siguiente.segundos) };
  }
  const motivo = rutaCancelada
    ? "Ruta cancelada"
    : bus.estadoMostrado === "EN_RUTA" || bus.estadoMostrado === "RETRASADO"
      ? "Fin del recorrido"
      : ETIQUETA_ESTADO_BUS[bus.estadoMostrado];
  return { paradero: "Sin próximo paradero", tiempo: `${motivo}: sin tiempo estimado` };
}

/**
 * Ventana con el detalle de la unidad elegida, sobre el mapa y junto a la unidad.
 * Sigue al marcador cuadro a cuadro (también durante su desplazamiento suave), hay
 * una sola a la vez y se cierra con su botón, con Escape o al elegir otra cosa.
 */
export function VentanaBusMapa({
  bus,
  etas,
  rutaCancelada,
  conUltimaSenal = false,
  contenedorRef,
  enfocarAlAbrirRef,
  claveEnfoqueTeclado = 0,
  alCerrar,
}: Props) {
  const ventanaRef = useRef<HTMLDivElement | null>(null);
  const alCerrarRef = useRef(alCerrar);
  const idTitulo = useId();
  const idDetalle = useId();

  useEffect(() => {
    alCerrarRef.current = alCerrar;
  }, [alCerrar]);

  // Seguimiento de la unidad: se lee la posición real del marcador en cada cuadro.
  useLayoutEffect(() => {
    const contenedor = contenedorRef.current;
    const ventana = ventanaRef.current;
    if (!contenedor || !ventana) return;
    let cuadro = 0;
    let ultimo = "";
    const paso = () => {
      cuadro = requestAnimationFrame(paso);
      const marcador = buscarMarcador(contenedor, bus.id);
      const etiqueta = marcador?.querySelector(".burra-bus-etiqueta") ?? marcador;
      const base = contenedor.getBoundingClientRect();
      if (!etiqueta || base.width === 0) {
        if (ultimo !== "oculta") ventana.style.visibility = "hidden";
        ultimo = "oculta";
        return;
      }
      const caja = relativa(etiqueta.getBoundingClientRect(), base);
      // Con la unidad a medio salir del encuadre (centro fuera), la ventana se oculta: no se
      // muestra una ventana junto a una unidad que no se ve.
      const centroX = caja.x + caja.ancho / 2;
      const centroY = caja.y + caja.alto / 2;
      const fuera = centroX < 0 || centroX > base.width || centroY < 0 || centroY > base.height;
      if (fuera) {
        if (ultimo !== "oculta") ventana.style.visibility = "hidden";
        ultimo = "oculta";
        return;
      }
      const reservadas: ZonaReservada[] = [];
      for (const el of contenedor.querySelectorAll(".leaflet-control-zoom")) {
        reservadas.push({ ...relativa(el.getBoundingClientRect(), base), peso: PESO_ZOOM });
      }
      for (const el of contenedor.querySelectorAll(".leaflet-control-attribution")) {
        reservadas.push({ ...relativa(el.getBoundingClientRect(), base), peso: PESO_CREDITO });
      }
      for (const el of document.querySelectorAll("[data-mapa-reservado]")) {
        const r = relativa(el.getBoundingClientRect(), base);
        if (solape(r, { x: 0, y: 0, ancho: base.width, alto: base.height }) > 0) {
          reservadas.push({ ...r, peso: PESO_BOTON });
        }
      }
      const pos = colocarVentanaBus(
        caja,
        { ancho: ventana.offsetWidth, alto: ventana.offsetHeight },
        { ancho: base.width, alto: base.height },
        reservadas,
      );
      const firma = `${Math.round(pos.x)},${Math.round(pos.y)}`;
      if (firma !== ultimo) {
        ventana.style.transform = `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px)`;
        ventana.style.visibility = "visible";
        ultimo = firma;
      }
    };
    paso();
    return () => cancelAnimationFrame(cuadro);
  }, [bus.id, contenedorRef]);

  // Al abrirse con el teclado el foco entra en la ventana (sin desplazar la página).
  useEffect(() => {
    if (enfocarAlAbrirRef.current) {
      enfocarAlAbrirRef.current = false;
      ventanaRef.current?.focus({ preventScroll: true });
    }
  }, [bus.id, enfocarAlAbrirRef, claveEnfoqueTeclado]);

  // Cierra y, si el foco estaba en la ventana, lo devuelve a la unidad.
  const cerrar = () => {
    const ventana = ventanaRef.current;
    const contenedor = contenedorRef.current;
    const foco = ventana?.contains(document.activeElement) ?? false;
    alCerrarRef.current();
    if (foco && contenedor) buscarMarcador(contenedor, bus.id)?.focus({ preventScroll: true });
  };
  const cerrarRef = useRef(cerrar);
  useEffect(() => {
    cerrarRef.current = cerrar;
  });

  // Escape cierra la ventana mientras está abierta (salvo que haya un diálogo o una
  // lista desplegable encima, que tienen su propio Escape).
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][data-state="open"], [role="listbox"]')) return;
      cerrarRef.current();
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, []);

  const estadoTexto = ETIQUETA_ESTADO_BUS[bus.estadoMostrado];
  const parada = proximaParada(bus, etas, rutaCancelada);

  return (
    <div
      ref={ventanaRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={idTitulo}
      aria-describedby={idDetalle}
      tabIndex={-1}
      data-ventana-bus={bus.id}
      // Visible desde el primer cuadro en que se conoce la posición de la unidad.
      style={{ visibility: "hidden" }}
      className="absolute top-0 left-0 z-[450] w-[min(17rem,calc(100%-1rem))] rounded-tarjeta border border-linea bg-superficie p-3 shadow-3 outline-none focus-visible:ring-2 focus-visible:ring-acento"
    >
      {/* El botón de cerrar va en la esquina, fuera del flujo: conserva sus 44 px táctiles sin
          sumar alto a la ventana (en el mapa del celular debe caber arriba o abajo de la unidad). */}
      <div className="pr-9">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h3
            id={idTitulo}
            className="cifras font-display text-subtitulo font-bold leading-tight text-texto"
          >
            Unidad {bus.numeroUnidad}
          </h3>
          <ChipEstado tono={TONO_ESTADO_BUS[bus.estadoMostrado]} texto={estadoTexto} />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-0.5 right-0.5"
          aria-label={`Cerrar ventana de Unidad ${bus.numeroUnidad}`}
          onClick={cerrar}
        >
          <X aria-hidden className="size-4" strokeWidth={1.75} />
        </Button>
      </div>

      <div id={idDetalle} className="mt-1.5 space-y-1.5">
        <p className="text-nota leading-snug text-texto-suave">
          {bus.nombreRuta} · {ETIQUETA_SENTIDO[bus.sentido]}
          {bus.tipo === "MINIBUS" && " · Minibús"}
        </p>
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-0.5 border-t border-linea pt-1.5 text-cuerpo-sm">
          <dt className="text-nota text-texto-suave">Próximo paradero</dt>
          <dd className="min-w-0 text-right font-semibold text-pretty text-texto [overflow-wrap:anywhere]">{parada.paradero}</dd>
          <dt className="text-nota text-texto-suave">Tiempo estimado</dt>
          <dd className="cifras text-right font-semibold text-texto">{parada.tiempo}</dd>
        </dl>
        {conUltimaSenal && (
          <p className="cifras text-nota text-texto-suave">
            Última señal: {formatearUltimaSenal(bus.segundosDesdeSenal)}
          </p>
        )}
      </div>
    </div>
  );
}
