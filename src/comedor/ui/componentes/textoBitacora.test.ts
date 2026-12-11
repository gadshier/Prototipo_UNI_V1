import { describe, expect, it } from "vitest";
import { MENSAJES } from "@/comedor/aplicacion";
import { SIN_RESERVA_NEUTRO, detalleVisible } from "./textoBitacora";

describe("detalleVisible (O1-C2)", () => {
  it("con la atención convencional oculta cambia el texto de SIN_RESERVA por uno neutro", () => {
    const detalle = `20260001B: ${MENSAJES.SIN_RESERVA}`;
    expect(detalleVisible(detalle, false)).toBe(`20260001B: ${SIN_RESERVA_NEUTRO}`);
    expect(detalleVisible(detalle, false)).not.toMatch(/convencional/i);
  });
  it("con la atención convencional visible deja el mensaje del dominio", () => {
    const detalle = `20260001B: ${MENSAJES.SIN_RESERVA}`;
    expect(detalleVisible(detalle, true)).toBe(detalle);
  });
  it("no altera otros detalles", () => {
    expect(detalleVisible("Reserva R-0001 vencida", false)).toBe("Reserva R-0001 vencida");
  });
});
