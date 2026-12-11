import { describe, expect, it } from "vitest";
import { acciones, almacen, selectores } from "@/burra/aplicacion";
import { ETIQUETA_ESTADO_BUS, motivoNoAplicaRetraso, motivoNoAplicaSenal } from "./presentacion";

acciones.reiniciarDemo(); // estado semilla
const flota = selectores.flota(almacen.getState());
const unidad = (id: string) => flota.find((b) => b.id === id)!;

describe("simulaciones solo sobre unidades compatibles", () => {
  it("retraso: aplica a una unidad en ruta (03)", () => {
    expect(motivoNoAplicaRetraso(unidad("u03"), false)).toBeNull();
  });
  it("retraso: no aplica a la Unidad 06 sin señal y lo explica", () => {
    expect(motivoNoAplicaRetraso(unidad("u06"), false)).toMatch(/Unidad 06 figura como «Sin señal»/);
  });
  it("retraso: no aplica a la Unidad 09 fuera de servicio", () => {
    expect(motivoNoAplicaRetraso(unidad("m09"), false)).toMatch(/Unidad 09 figura como «Fuera de servicio»/);
  });
  it("retraso: no aplica a una unidad de una ruta cancelada", () => {
    expect(motivoNoAplicaRetraso(unidad("u04"), true)).toMatch(/ruta.*sin servicio/);
  });
  it("estados en femenino, como «la Unidad»", () => {
    expect([ETIQUETA_ESTADO_BUS.AVERIADO, ETIQUETA_ESTADO_BUS.RETRASADO, ETIQUETA_ESTADO_BUS.DETENIDO]).toEqual([
      "Averiada",
      "Retrasada",
      "Detenida",
    ]);
  });
  it("señal: no se puede quitar la señal a la Unidad 09 fuera de servicio", () => {
    expect(motivoNoAplicaSenal(unidad("m09"))).toMatch(/Unidad 09 no está en servicio/);
  });
  it("señal: sí se puede restablecer la de la 06 y quitar la de la 03", () => {
    expect(motivoNoAplicaSenal(unidad("u06"))).toBeNull();
    expect(motivoNoAplicaSenal(unidad("u03"))).toBeNull();
  });
});

describe("marcadores del mapa de flota", () => {
  it("la M09 estacionada se dibuja bajo su punto y por debajo de la U04 que circula", async () => {
    const { colocacionMarcadorBus } = await import("./CapaBusesLeaflet");
    const m09 = colocacionMarcadorBus(unidad("m09"), false, false, true);
    const u04 = colocacionMarcadorBus(unidad("u04"), false, false, true);
    expect(m09.zIndexOffset).toBeLessThan(u04.zIndexOffset);
    expect(m09.iconAnchor[1]).toBeLessThan(0);
    expect(u04.iconAnchor).toEqual([24, 16]);
  });
});
