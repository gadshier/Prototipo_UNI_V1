"use client";

import { useSyncExternalStore } from "react";
import { acciones, almacen } from "@/comedor/aplicacion";
import { CLAVE_REINICIO } from "@/compartido/estado";

/**
 * «Época» de las pantallas del Comedor: sube cada vez que la demo se reinicia.
 * Las pantallas se vuelven a montar con ella como `key`, así ningún estado local
 * (un resultado de la puerta, un diálogo abierto, el paso de la reserva) sobrevive
 * a «Reiniciar demo».
 *
 * Sube:
 * - al pulsar cualquier «Reiniciar demo» del Comedor en esta ventana;
 * - cuando la bitácora se acorta (reinicio en otra ventana con el estado ya cambiado);
 * - cuando otra ventana reinicia aunque la bitácora siga en su tamaño de semilla:
 *   esa ventana borra lo guardado antes de reiniciar (evento `storage` con valor
 *   nulo) y además puede anunciar el reinicio en la clave común de reinicios.
 */
let epoca = 0;
const oyentes = new Set<() => void>();
let dejarDeVigilar: (() => void) | null = null;

/** Clave donde «Reiniciar demo» se anuncia a las demás ventanas (barra común). */
const CLAVE_ANUNCIO_REINICIO = CLAVE_REINICIO;

let ultimoAviso = -Infinity;
/**
 * Un mismo reinicio puede llegar por varias vías casi a la vez (aviso común, borrado de la
 * clave, bitácora más corta). Se agrupan para remontar una sola vez (sin parpadeo doble).
 */
const AGRUPAR_MS = 600;

function avisar() {
  epoca += 1;
  ultimoAviso = Date.now();
  for (const oyente of oyentes) oyente();
}

function avisarAgrupado() {
  if (Date.now() - ultimoAviso < AGRUPAR_MS) return;
  avisar();
}

function claveAlmacen(): string {
  return almacen.persist.getOptions().name ?? "";
}

function anuncioIncluyeComedor(valor: string | null): boolean {
  if (!valor) return false;
  try {
    const datos: unknown = JSON.parse(valor);
    const claves = typeof datos === "object" && datos !== null ? (datos as { claves?: unknown }).claves : undefined;
    // Sin lista de claves, se toma como reinicio general.
    return !Array.isArray(claves) || claves.includes(claveAlmacen());
  } catch {
    return false;
  }
}

/** Se instala con el primer oyente y se quita con el último (nunca durante el render). */
function vigilar(): () => void {
  let previos = almacen.getState().eventos.length;
  const quitarAlmacen = almacen.subscribe((estado) => {
    const ahora = estado.eventos.length;
    if (ahora < previos) avisarAgrupado();
    previos = ahora;
  });

  const alCambiarOtraVentana = (evento: StorageEvent) => {
    if (evento.key === null) {
      // `localStorage.clear()` en otra ventana.
      avisarAgrupado();
      return;
    }
    if (evento.key === claveAlmacen() && evento.newValue === null) {
      avisarAgrupado();
      return;
    }
    if (evento.key === CLAVE_ANUNCIO_REINICIO && anuncioIncluyeComedor(evento.newValue)) avisarAgrupado();
  };

  try {
    window.addEventListener("storage", alCambiarOtraVentana);
  } catch {
    // Sin ventana (pruebas en Node): solo se vigila la bitácora.
  }

  return () => {
    quitarAlmacen();
    try {
      window.removeEventListener("storage", alCambiarOtraVentana);
    } catch {
      // Nada que quitar.
    }
  };
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  if (!dejarDeVigilar) dejarDeVigilar = vigilar();
  return () => {
    oyentes.delete(oyente);
    if (oyentes.size === 0 && dejarDeVigilar) {
      dejarDeVigilar();
      dejarDeVigilar = null;
    }
  };
}

/**
 * Reinicia la demo y limpia el estado local de todas las pantallas del Comedor.
 * Las otras ventanas se enteran por el aviso común que escribe «Reiniciar demo»
 * (`CLAVE_REINICIO`), aunque el estado nuevo sea idéntico al que ya tenían.
 */
export function reiniciarDemoComedor(): void {
  const antes = epoca;
  acciones.reiniciarDemo();
  // Si la bitácora no se acortó (nada había cambiado), igual se limpian las pantallas.
  if (epoca === antes) avisar();
}

/** Número que cambia en cada reinicio; úsalo como `key` del contenido de una pantalla. */
export function useEpocaReinicio(): number {
  return useSyncExternalStore(
    suscribir,
    () => epoca,
    () => 0,
  );
}
