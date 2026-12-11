import { describe, expect, it } from "vitest";
import { acciones, almacen } from "./index";

/** Las acciones explícitas se guardan al instante; el tic sigue espaciado (cada 3 s). */
describe("volcado tras acciones explícitas", () => {
  const guardado = () => JSON.parse(localStorage.getItem("uni-burra-v2") ?? "null")?.state;

  it("una simulación queda escrita en el navegador sin esperar los 3 s", async () => {
    await almacen.persist.rehydrate();
    acciones.reiniciarDemo();
    const antes = almacen.getState().incidencias.length;
    expect(acciones.simularDesvio("ves").ok).toBe(true);
    expect(guardado()?.incidencias.length).toBe(antes + 1);
  });

  it("el tic no fuerza la escritura", async () => {
    acciones.seleccionarParadero("sjl-5");
    const reloj = guardado()?.reloj;
    acciones.tic();
    expect(almacen.getState().reloj).toBeGreaterThan(reloj);
    expect(guardado()?.reloj).toBe(reloj);
  });
});
