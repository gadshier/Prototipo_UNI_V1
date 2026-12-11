"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import type { BusEnMapa, Ruta } from "@/burra/aplicacion";

type Props = {
  rutas: Ruta[];
  rutaActivaId?: string | null;
  buses: BusEnMapa[];
  paraderoSeleccionadoId?: string | null;
  busProximoId?: string | null;
  claveEncuadreCompleto?: number;
  claveRedimensionar?: number;
  modo: "estudiante" | "flota";
  contenedorRef: React.RefObject<HTMLDivElement | null>;
};

function encuadrarSeguro(
  mapa: L.Map,
  puntos: [number, number][],
  opciones: L.FitBoundsOptions,
): void {
  if (puntos.length === 0) return;
  try {
    if (puntos.length === 1) {
      mapa.setView(puntos[0], 14, { animate: false });
      return;
    }
    const limites = L.latLngBounds(puntos);
    if (limites.isValid()) {
      mapa.fitBounds(limites, { animate: false, ...opciones });
    }
  } catch {
    // Evitar errores si el contenedor todavía está colapsado.
  }
}

/** Controla el encuadre inicial, «Ver ruta completa», zoom y `invalidateSize`. */
export function ControlVistaMapa({
  rutas,
  rutaActivaId,
  buses,
  paraderoSeleccionadoId,
  busProximoId,
  claveEncuadreCompleto = 0,
  claveRedimensionar = 0,
  modo,
  contenedorRef,
}: Props) {
  const mapa = useMap();
  const claveEncuadreInicialRef = useRef<string>("");
  const ultimaClaveCompletaRef = useRef<number>(claveEncuadreCompleto);
  const busesRef = useRef<BusEnMapa[]>(buses);

  useEffect(() => {
    busesRef.current = buses;
  }, [buses]);

  // Suprime la transición lineal de los marcadores mientras cambia el zoom o el tamaño:
  // así no «planean» hacia su nueva posición en pantalla. La clase se quita dos cuadros
  // después, cuando el navegador ya aplicó la posición nueva sin transición.
  useEffect(() => {
    let cuadro = 0;
    const suspender = () => {
      window.cancelAnimationFrame(cuadro);
      contenedorRef.current?.classList.add("burra-mapa-zoom");
    };
    const reanudar = () => {
      window.cancelAnimationFrame(cuadro);
      cuadro = window.requestAnimationFrame(() => {
        cuadro = window.requestAnimationFrame(() => {
          contenedorRef.current?.classList.remove("burra-mapa-zoom");
        });
      });
    };
    const alRedimensionar = () => {
      suspender();
      reanudar();
    };
    mapa.on("zoomstart", suspender);
    mapa.on("zoomend", reanudar);
    mapa.on("resize viewreset", alRedimensionar);
    return () => {
      window.cancelAnimationFrame(cuadro);
      mapa.off("zoomstart", suspender);
      mapa.off("zoomend", reanudar);
      mapa.off("resize viewreset", alRedimensionar);
    };
  }, [mapa, contenedorRef]);

  // Observa cambios de tamaño y visibilidad para ejecutar `invalidateSize`.
  useEffect(() => {
    const elemento = contenedorRef.current;
    if (!elemento) return;

    const actualizarTamano = () => {
      try {
        mapa.invalidateSize({ animate: false });
      } catch {
        // Ignorar si el mapa ya fue desmontado.
      }
    };

    const observador =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(actualizarTamano)
        : null;
    observador?.observe(elemento);

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") {
        actualizarTamano();
      }
    };
    document.addEventListener("visibilitychange", alCambiarVisibilidad);

    return () => {
      observador?.disconnect();
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [mapa, contenedorRef]);

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      try {
        mapa.invalidateSize({ animate: false });
      } catch {
        // Ignorar si el mapa fue desmontado.
      }
    }, 60);
    return () => window.clearTimeout(temporizador);
  }, [mapa, claveRedimensionar]);

  // Encuadre inicial y al cambiar de ruta o paradero.
  useEffect(() => {
    const firma =
      modo === "estudiante"
        ? `est:${rutaActivaId ?? ""}:${paraderoSeleccionadoId ?? ""}`
        : `flota:${rutaActivaId ?? "todas"}`;

    if (claveEncuadreInicialRef.current === firma) return;
    claveEncuadreInicialRef.current = firma;

    if (modo === "estudiante") {
      const ruta = rutas.find((r) => r.id === rutaActivaId) ?? rutas[0];
      if (!ruta) return;
      const paradero = ruta.paraderos.find((p) => p.id === paraderoSeleccionadoId);
      const busProximo = busesRef.current.find((b) => b.id === busProximoId);

      if (paradero && busProximo) {
        // Más margen arriba: ahí flota el botón «Ver ruta completa» y no debe tapar al bus.
        encuadrarSeguro(mapa, [paradero.posicion, busProximo.posicion], {
          paddingTopLeft: [48, 88],
          paddingBottomRight: [48, 48],
          maxZoom: 15,
        });
      } else {
        encuadrarSeguro(mapa, ruta.trazado, {
          paddingTopLeft: [28, 72],
          paddingBottomRight: [28, 28],
          maxZoom: 14,
        });
      }
      return;
    }

    // Modo flota: encuadra la ruta filtrada o las cuatro rutas completas.
    const rutasObjetivo = rutaActivaId
      ? rutas.filter((r) => r.id === rutaActivaId)
      : rutas;
    const puntos = rutasObjetivo.flatMap((r) => r.trazado);
    encuadrarSeguro(mapa, puntos, { padding: [32, 32], maxZoom: 13 });
  }, [mapa, modo, rutas, rutaActivaId, paraderoSeleccionadoId, busProximoId]);

  // Botón explícito «Ver ruta completa» / «Ver toda la flota».
  useEffect(() => {
    if (claveEncuadreCompleto === ultimaClaveCompletaRef.current) return;
    ultimaClaveCompletaRef.current = claveEncuadreCompleto;

    const rutasObjetivo = rutaActivaId
      ? rutas.filter((r) => r.id === rutaActivaId)
      : rutas;
    const puntos = rutasObjetivo.flatMap((r) => r.trazado);
    encuadrarSeguro(mapa, puntos, {
      paddingTopLeft: [28, modo === "estudiante" ? 72 : 28],
      paddingBottomRight: [28, 28],
      maxZoom: 14,
    });
  }, [mapa, modo, claveEncuadreCompleto, rutas, rutaActivaId]);

  return null;
}
