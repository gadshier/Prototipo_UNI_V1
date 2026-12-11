// @vitest-environment jsdom
// Ida y vuelta con el almacén real del Comedor: lo guardado en el navegador, leído por un
// almacén nuevo con la misma clave (lo que ocurre con un F5), da exactamente el mismo estado.
import { beforeEach, describe, expect, it } from "vitest";
import { crearAlmacen } from "@/compartido/estado";
import { VERSION_SEMILLA, crearSemilla } from "@/comedor/datos";
import { CARNET_DEMO, acciones, almacen, fijarActor, selectores } from "@/comedor/aplicacion";
import type { EstadoAlmacen } from "../almacen";

const CLAVE = almacen.persist.getOptions().name ?? "";

/** Solo los datos (sin funciones), para comparar estados. */
function datos(e: object) {
  return JSON.parse(JSON.stringify(e));
}

describe("ida y vuelta del estado guardado (F5 a mitad de demo)", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    fijarActor("Administrador");
  });

  it("varias acciones → almacén nuevo con la misma clave → mismo estado, no la semilla", async () => {
    const ALM = "hoy-almuerzo";
    expect(acciones.validarEntrega(CARNET_DEMO, ALM).ok).toBe(true);
    expect(acciones.simularVencimiento(ALM).ok).toBe(true);
    expect(acciones.ajustarCapacidad(ALM, 10, "Lote extra").ok).toBe(true);
    expect(acciones.simularAltaDemanda(ALM).ok).toBe(true);
    expect(acciones.simularDosALaVez(ALM).ok).toBe(true);
    expect(acciones.cerrarReservas(ALM).ok).toBe(true);

    const antes = datos(almacen.getState());
    expect(antes).not.toEqual(datos(crearSemilla()));
    expect(localStorage.getItem(CLAVE)).not.toBeNull();

    const nuevo = crearAlmacen<EstadoAlmacen>(
      CLAVE,
      (set) => ({ ...crearSemilla(), reiniciarDemo: () => set(crearSemilla()) }),
      { version: VERSION_SEMILLA },
    );
    await nuevo.persist.rehydrate();

    expect(datos(nuevo.getState())).toEqual(antes);
    expect(selectores.contadores(nuevo.getState(), ALM)).toEqual(selectores.contadores(almacen.getState(), ALM));
  });
});
