import { describe, expect, it } from "vitest";
import { lineaDeTiempo } from "@/comedor/dominio";
import { crearSemilla } from "@/comedor/datos";

/**
 * El campo de la línea de tiempo propone como ejemplo el código más reciente con historia en
 * la bitácora: en la semilla tiene que existir al menos uno con eventos.
 */
describe("ejemplo de la línea de tiempo", () => {
  it("la semilla tiene un código de reserva con eventos en la bitácora", () => {
    const e = crearSemilla();
    const codigo = [...e.eventos].reverse().find((ev) => ev.reservaCodigo)?.reservaCodigo;
    expect(codigo).toBeTruthy();
    expect(lineaDeTiempo(e, codigo!).length).toBeGreaterThan(0);
  });
});
