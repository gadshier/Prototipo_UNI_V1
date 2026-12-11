import { describe, expect, it } from "vitest";
import type { Contadores, Evento } from "@/comedor/aplicacion";
import { detalleEntregas, eventosVisibles, filasEntregas } from "./vistaCanales";

const c = (entregadas: number, digital: number, paraLlevar: number): Contadores =>
  ({ planificadas: 0, capacidad: 0, retenidas: 0, entregadas, entregadasDigital: digital, entregadasConvencional: entregadas - digital, paraLlevar, disponibles: 0, noShow: 0, canceladas: 0 }) as Contadores;

describe("vistaCanales (O1-C3)", () => {
  it("con el interruptor apagado no hay fila convencional y las filas suman el total y el 100 %", () => {
    const filas = filasEntregas(c(121, 91, 37), false);
    expect(filas.map((f) => f.etiqueta).join(" ")).not.toMatch(/convencional|digital/i);
    expect(filas.reduce((s, f) => s + f.valor, 0)).toBe(121);
    expect(filas.reduce((s, f) => s + f.porcentaje, 0)).toBe(100);
  });
  it("con 0 entregas los porcentajes son 0", () => {
    expect(filasEntregas(c(0, 0, 0), false).map((f) => f.porcentaje)).toEqual([0, 0]);
  });
  it("con el interruptor encendido vuelve la fila «Atención convencional»", () => {
    const filas = filasEntregas(c(120, 90, 30), true);
    expect(filas.map((f) => f.etiqueta)).toContain("Atención convencional");
    expect(filas[0].valor + filas[1].valor).toBe(120);
  });
  it("detalle del total sin «Conv.» con el interruptor apagado, y suma el total", () => {
    expect(detalleEntregas(c(120, 90, 30), false)).toBe("En comedor 90 · Para llevar 30");
    expect(detalleEntregas(c(120, 90, 30), true)).toBe("Digital 90 · Conv. 30");
  });
  it("la bitácora oculta las entregas convencionales solo con el interruptor apagado", () => {
    const evs = [
      { hora: 1, tipo: "ENTREGA_CONVENCIONAL", actor: "Operador", detalle: "Atención convencional a X" },
      { hora: 2, tipo: "ENTREGA_DIGITAL", actor: "Operador", detalle: "R-1" },
    ] as Evento[];
    expect(eventosVisibles(evs, false).map((e) => e.hora)).toEqual([2]);
    expect(eventosVisibles(evs, true)).toHaveLength(2);
  });
});
