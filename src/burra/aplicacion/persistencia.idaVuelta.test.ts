import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Ida y vuelta con el almacén real de La Burra: un F5 a mitad de demo no debe
 * reiniciar ni perder nada, aunque el almacén escriba al navegador cada 3 s.
 * El «F5» se imita volviendo a importar los módulos (almacén nuevo, misma clave).
 */
function soloDatos(estado: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(estado).filter(([, v]) => typeof v !== "function"));
}

describe("persistencia de La Burra (ida y vuelta)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("varias acciones → recarga inmediata (pagehide) → mismo estado", async () => {
    const antes = await import("./index");
    await antes.almacen.persist.rehydrate();
    antes.acciones.reiniciarDemo();
    antes.acciones.seleccionarRuta(antes.RUTAS[1].id);
    antes.acciones.tic();
    antes.acciones.reportarFalla(antes.BUS_DEMO_ID);
    const incidencia = antes.selectores.incidencias(antes.almacen.getState(), "ABIERTAS")[0];
    expect(incidencia).toBeDefined();
    expect(antes.acciones.gestionarIncidencia(incidencia.id, "EN_REVISION").ok).toBe(true);
    expect(antes.acciones.simularRetraso("u01", 8).ok).toBe(true);
    antes.acciones.cambiarFactor("RAPIDO");
    const esperado = soloDatos(antes.almacen.getState());

    // F5 justo después de la última acción: lo pendiente se vuelca al ocultar la página.
    window.dispatchEvent(new Event("pagehide"));

    vi.resetModules();
    const despues = await import("./index");
    await despues.almacen.persist.rehydrate();
    expect(despues.almacen).not.toBe(antes.almacen);
    expect(soloDatos(despues.almacen.getState())).toEqual(esperado);
  });
});
