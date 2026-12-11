import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  acciones,
  almacen,
  fijarActor,
  formatearEta,
  selectores,
  useBurra,
  useRelojBurra,
} from "./index";

describe("Casos de uso P1 y utilidades de interfaz pública", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    fijarActor("Conductor");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("iniciarViaje inicia viaje en bus detenido/fuera de servicio, sube viajesDelDia y valida rechazos en orden", () => {
    const noExiste = acciones.iniciarViaje("u99");
    expect(noExiste.ok).toBe(false);
    if (!noExiste.ok) expect(noExiste.motivo).toBe("NO_EXISTE");

    // u03 ya tiene viaje iniciado -> VIAJE_YA_INICIADO
    const yaIniciado = acciones.iniciarViaje("u03");
    expect(yaIniciado.ok).toBe(false);
    if (!yaIniciado.ok) expect(yaIniciado.motivo).toBe("VIAJE_YA_INICIADO");

    // Si u03 está averiado -> BUS_AVERIADO va antes que VIAJE_YA_INICIADO
    acciones.reportarFalla("u03");
    const averiado = acciones.iniciarViaje("u03");
    expect(averiado.ok).toBe(false);
    if (!averiado.ok) expect(averiado.motivo).toBe("BUS_AVERIADO");

    const viajesAntes = selectores.indicadores(almacen.getState()).viajesDelDia;
    const ok = acciones.iniciarViaje("u08");
    expect(ok).toEqual({ ok: true });

    const estado = almacen.getState();
    const u08 = estado.buses.find((b) => b.id === "u08")!;
    expect(u08.estado).toBe("EN_RUTA");
    expect(u08.avance).toBe(0);
    expect(u08.viajeIniciado).toBe(true);
    expect(selectores.indicadores(estado).viajesDelDia).toBe(viajesAntes + 1);
  });

  it("finalizarViaje pone bus FUERA_DE_SERVICIO, viajeIniciado false y rechaza SIN_VIAJE / NO_EXISTE", () => {
    const noExiste = acciones.finalizarViaje("u99");
    expect(noExiste.ok).toBe(false);
    if (!noExiste.ok) expect(noExiste.motivo).toBe("NO_EXISTE");

    const sinViaje = acciones.finalizarViaje("u08");
    expect(sinViaje.ok).toBe(false);
    if (!sinViaje.ok) expect(sinViaje.motivo).toBe("SIN_VIAJE");

    const ok = acciones.finalizarViaje("u03");
    expect(ok).toEqual({ ok: true });

    const u03 = almacen.getState().buses.find((b) => b.id === "u03")!;
    expect(u03.estado).toBe("FUERA_DE_SERVICIO");
    expect(u03.viajeIniciado).toBe(false);
  });

  it("cambiarSentido, cambiarTurno y marcarAvisoLeido actualizan preferencias y avisos", () => {
    acciones.cambiarSentido("RETORNO");
    expect(almacen.getState().preferencias.sentido).toBe("RETORNO");

    acciones.cambiarTurno("NOCHE");
    expect(almacen.getState().preferencias.turno).toBe("NOCHE");

    const primerAviso = almacen.getState().avisos[0];
    expect(primerAviso.leido).toBe(false);
    acciones.marcarAvisoLeido(primerAviso.id);
    const actualizado = almacen
      .getState()
      .avisos.find((a) => a.id === primerAviso.id)!;
    expect(actualizado.leido).toBe(true);
  });

  it("simularDesvio, seleccionarParadero, alternarFavorito, formatearEta y selectores auxiliares funcionan", () => {
    const desvio = acciones.simularDesvio("sjl");
    expect(desvio.ok).toBe(true);
    expect(selectores.rutaCancelada(almacen.getState(), "sjl")).toBe(false);

    const noParadero = acciones.seleccionarParadero("inexistente");
    expect(noParadero.ok).toBe(false);
    if (!noParadero.ok) expect(noParadero.motivo).toBe("NO_EXISTE");

    expect(acciones.seleccionarParadero("sjl-3").ok).toBe(true);
    expect(almacen.getState().preferencias.paraderoId).toBe("sjl-3");

    acciones.alternarFavorito();
    expect(almacen.getState().preferencias.favorito).toBe("sjl-3");
    acciones.alternarFavorito();
    expect(almacen.getState().preferencias.favorito).toBeNull();

    expect(formatearEta(59)).toBe("Llegando");
    expect(formatearEta(60)).toBe("Llega en 1 min");
    expect(formatearEta(415)).toBe("Llega en 7 min");
    expect(selectores.horaReloj(almacen.getState())).toBe("06:40:00");
    expect(selectores.ruta("sjl").nombre).toBe("San Juan de Lurigancho");
    expect(selectores.incidencias(almacen.getState(), "CERRADAS").length).toBe(1);
    expect(selectores.incidencias(almacen.getState(), "ABIERTAS").length).toBe(1);
    expect(selectores.incidencias(almacen.getState(), "TODAS").length).toBe(2);
    expect(selectores.busesDisponiblesParaReemplazo(almacen.getState()).map((b) => b.id)).toEqual([
      "u08",
      "m09",
    ]);
  });

  it("useBurra y useRelojBurra integran el almacén y avanzan el reloj con temporizador", () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => {
      useRelojBurra();
      return useBurra((e) => e.reloj);
    });

    const relojInicial = result.current;
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(relojInicial + 15);
    unmount();
  });
});
