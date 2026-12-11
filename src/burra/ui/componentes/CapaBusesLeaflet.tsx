"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import type { BusEnMapa, EstadoMostrado } from "@/burra/aplicacion";
import { ETIQUETA_ESTADO_BUS } from "./presentacion";

type Props = {
  buses: BusEnMapa[];
  busSeleccionadoId?: string | null;
  busProximoId?: string | null;
  /** `teclado` cuando se eligió con Enter o Espacio (la ventana recibe el foco). */
  alSeleccionarBus?: (busId: string, origen: "teclado" | "puntero") => void;
  /** Marcador reducido (solo número) para el mapa de toda la flota. */
  compacto?: boolean;
};

type RegistroMarcador = {
  marcador: L.Marker;
  ultimoAvance: number;
  ultimaFirmaIcono: string;
};

const COLOR_FONDO_ESTADO: Record<EstadoMostrado, string> = {
  EN_RUTA: "var(--estado-verde)",
  RETRASADO: "var(--estado-ambar)",
  AVERIADO: "var(--estado-rojo)",
  SIN_SENAL: "var(--estado-gris)",
  DETENIDO: "var(--estado-gris)",
  FUERA_DE_SERVICIO: "var(--estado-gris)",
};

const COLOR_TEXTO_ESTADO: Record<EstadoMostrado, string> = {
  EN_RUTA: "var(--sobre-acento)",
  RETRASADO: "var(--texto)",
  AVERIADO: "var(--sobre-acento)",
  SIN_SENAL: "var(--sobre-acento)",
  DETENIDO: "var(--sobre-acento)",
  FUERA_DE_SERVICIO: "var(--sobre-acento)",
};

function iconoSvgEstado(estado: EstadoMostrado): string {
  switch (estado) {
    case "EN_RUTA":
      return `<span class="burra-punto-vivo" aria-hidden="true"></span>`;
    case "RETRASADO":
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
    case "AVERIADO":
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`;
    case "SIN_SENAL":
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" x2="22" y1="2" y2="22"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/></svg>`;
    case "DETENIDO":
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>`;
    case "FUERA_DE_SERVICIO":
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="4.93" x2="19.07" y1="4.93" y2="19.07"/></svg>`;
  }
}

/** Una unidad estacionada (detenida o fuera de servicio) en el mapa de flota. */
function estaEstacionada(bus: BusEnMapa): boolean {
  return bus.estadoMostrado === "DETENIDO" || bus.estadoMostrado === "FUERA_DE_SERVICIO";
}

/**
 * Orden y anclaje del marcador. En el mapa de flota las unidades estacionadas se
 * dibujan debajo de su punto y por debajo de las que circulan: así la M09 en la
 * cochera no tapa (ni queda tapada por) la U04 que sale de la misma cabecera.
 */
export function colocacionMarcadorBus(
  bus: BusEnMapa,
  seleccionado: boolean,
  esProximo: boolean,
  compacto: boolean,
): { zIndexOffset: number; iconAnchor: [number, number] } {
  const zIndexOffset = seleccionado ? 400 : esProximo ? 300 : compacto && estaEstacionada(bus) ? 100 : 200;
  if (!compacto) return { zIndexOffset, iconAnchor: [29, 22] };
  return { zIndexOffset, iconAnchor: estaEstacionada(bus) ? [24, -14] : [24, 16] };
}

/** Nombre accesible del marcador (va en el elemento enfocable que crea Leaflet). */
function nombreAccesibleBus(bus: BusEnMapa): string {
  return `Unidad ${bus.numeroUnidad}, ${bus.nombreRuta}, ${ETIQUETA_ESTADO_BUS[bus.estadoMostrado]}`;
}

function crearIconoBus(
  bus: BusEnMapa,
  seleccionado: boolean,
  esProximo: boolean,
  compacto: boolean,
): L.DivIcon {
  const fondo = COLOR_FONDO_ESTADO[bus.estadoMostrado];
  const texto = COLOR_TEXTO_ESTADO[bus.estadoMostrado];
  const prefijo = bus.tipo === "MINIBUS" ? "M" : "U";
  const etiqueta = compacto ? bus.numeroUnidad : `${prefijo}${bus.numeroUnidad}`;

  // Leaflet ya hace enfocable (tabindex, role=button) el elemento externo;
  // el interior no repite esos atributos para no crear dos paradas de tabulación.
  return L.divIcon({
    className: "burra-marcador-bus",
    iconSize: compacto ? [48, 32] : [58, 44],
    iconAnchor: colocacionMarcadorBus(bus, seleccionado, esProximo, compacto).iconAnchor,
    html: `<div class="burra-bus-boton" data-compacto="${compacto}">
      <span class="burra-bus-etiqueta" data-compacto="${compacto}" data-seleccionado="${seleccionado || esProximo ? "true" : "false"}" style="background:${fondo};color:${texto};">
        ${iconoSvgEstado(bus.estadoMostrado)}
        <span>${etiqueta}</span>
      </span>
    </div>`,
  });
}

/**
 * Administra los marcadores de buses sobre Leaflet sin remontar el mapa.
 * Aplica transición lineal de la duración del tic y salta sin animación
 * cuando el bus reinicia su vuelta (`avance` disminuye).
 */
export function CapaBusesLeaflet({
  buses,
  busSeleccionadoId,
  busProximoId,
  alSeleccionarBus,
  compacto = false,
}: Props) {
  const mapa = useMap();
  const registrosRef = useRef<Map<string, RegistroMarcador>>(new Map());
  const alSeleccionarRef = useRef(alSeleccionarBus);

  useEffect(() => {
    alSeleccionarRef.current = alSeleccionarBus;
  }, [alSeleccionarBus]);

  useEffect(() => {
    const registros = registrosRef.current;
    const idsActuales = new Set(buses.map((b) => b.id));

    // Retira marcadores de buses que ya no están en la vista actual.
    for (const [id, reg] of registros.entries()) {
      if (!idsActuales.has(id)) {
        reg.marcador.remove();
        registros.delete(id);
      }
    }

    for (const bus of buses) {
      const seleccionado = bus.id === busSeleccionadoId;
      const esProximo = bus.id === busProximoId;
      const firmaIcono = `${compacto}|${bus.numeroUnidad}|${bus.tipo}|${bus.estadoMostrado}|${seleccionado}|${esProximo}`;
      const existente = registros.get(bus.id);

      if (!existente) {
        const marcador = L.marker(bus.posicion, {
          icon: crearIconoBus(bus, seleccionado, esProximo, compacto),
          zIndexOffset: colocacionMarcadorBus(bus, seleccionado, esProximo, compacto).zIndexOffset,
          keyboard: true,
        }).addTo(mapa);
        marcador.getElement()?.setAttribute("aria-label", nombreAccesibleBus(bus));
        // La ventana de la unidad ubica su marcador por este atributo.
        marcador.getElement()?.setAttribute("data-bus-id", bus.id);

        // Con ratón, el foco al pulsar podía desplazar el panel y perder el clic.
        marcador.on("mousedown", (e: L.LeafletMouseEvent) => e.originalEvent.preventDefault());
        marcador.on("click", () => {
          alSeleccionarRef.current?.(bus.id, "puntero");
        });
        // Leaflet hace enfocable el marcador pero no convierte Enter o Espacio en clic;
        // se cancela la acción del navegador para que Espacio no desplace la página.
        marcador.on("keydown", (e: L.LeafletKeyboardEvent) => {
          if (e.originalEvent.key === "Enter" || e.originalEvent.key === " ") {
            e.originalEvent.preventDefault();
            alSeleccionarRef.current?.(bus.id, "teclado");
          }
        });

        const el = marcador.getElement();
        if (el) {
          el.classList.add("burra-bus-salto");
        }

        registros.set(bus.id, {
          marcador,
          ultimoAvance: bus.avance,
          ultimaFirmaIcono: firmaIcono,
        });
        continue;
      }

      if (existente.ultimaFirmaIcono !== firmaIcono) {
        existente.marcador.setIcon(crearIconoBus(bus, seleccionado, esProximo, compacto));
        existente.marcador.setZIndexOffset(
          colocacionMarcadorBus(bus, seleccionado, esProximo, compacto).zIndexOffset,
        );
        existente.marcador.getElement()?.setAttribute("aria-label", nombreAccesibleBus(bus));
        existente.marcador.getElement()?.setAttribute("data-bus-id", bus.id);
        existente.ultimaFirmaIcono = firmaIcono;
      }

      const el = existente.marcador.getElement();
      const dioLaVuelta = bus.avance < existente.ultimoAvance;
      const seMovio = bus.avance !== existente.ultimoAvance;

      if (el) {
        if (dioLaVuelta) {
          el.classList.remove("burra-bus-suave");
          el.classList.add("burra-bus-salto");
          existente.marcador.setLatLng(bus.posicion);
          // Fuerza el salto inmediato antes del siguiente tic.
          void el.offsetWidth;
        } else if (seMovio) {
          el.classList.remove("burra-bus-salto");
          el.classList.add("burra-bus-suave");
          existente.marcador.setLatLng(bus.posicion);
        } else {
          existente.marcador.setLatLng(bus.posicion);
        }
      } else {
        existente.marcador.setLatLng(bus.posicion);
      }

      existente.ultimoAvance = bus.avance;
    }
  }, [mapa, buses, busSeleccionadoId, busProximoId, compacto]);

  // Limpia todos los marcadores al desmontar.
  useEffect(() => {
    const registros = registrosRef.current;
    return () => {
      for (const reg of registros.values()) {
        reg.marcador.remove();
      }
      registros.clear();
    };
  }, []);

  return null;
}
