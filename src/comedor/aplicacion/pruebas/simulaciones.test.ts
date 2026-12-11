import { describe, expect, it } from "vitest";
import { comprobarInvariantes, contadores, simularAltaDemanda, simularDosALaVez } from "@/comedor/dominio";
import { crearSemilla } from "@/comedor/datos";
import { ALMUERZO, conDisponibles, exito, rechazo } from "./ayudas";

describe("simulaciones de demanda", () => {
  it("11. dos a la vez: una confirmada y una rechazada; termina en 0; con 0 → SIN_CUPO", () => {
    const e0 = crearSemilla();
    const { estado, datos } = exito(simularDosALaVez(e0, { servicioId: ALMUERZO }, "Administrador"));
    expect(datos.confirmada.estado).toBe("CONFIRMADA");
    expect(datos.rechazada.motivo).toBe("SIN_CUPO");
    expect(datos.rechazada.beneficiario.codigo).toMatch(/^2027\d{4}F$/);
    expect(datos.confirmada.beneficiario).not.toBe(datos.rechazada.beneficiario.codigo);
    expect(contadores(estado, ALMUERZO).disponibles).toBe(0);
    expect(estado.reloj).toBe(e0.reloj + 1);
    expect(estado.eventos).toHaveLength(e0.eventos.length + 1);
    expect(estado.eventos[estado.eventos.length - 1].tipo).toBe("DOS_A_LA_VEZ");
    expect(comprobarInvariantes(estado)).toEqual([]);
    rechazo(simularDosALaVez(estado, { servicioId: ALMUERZO }), "SIN_CUPO");
    rechazo(simularDosALaVez(e0, { servicioId: "hoy-cena" }), "SERVICIO_NO_ABIERTO");
  });

  it("dos a la vez con 1 disponible no crea relleno", () => {
    const e0 = conDisponibles(crearSemilla(), 1);
    const { estado } = exito(simularDosALaVez(e0, { servicioId: ALMUERZO }));
    expect(estado.reservas.length).toBe(e0.reservas.length + 1);
    expect(contadores(estado, ALMUERZO).disponibles).toBe(0);
  });

  it("12. alta demanda deja disponibles = 5; la segunda pulsación no cambia nada", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(simularAltaDemanda(e0, { servicioId: ALMUERZO }));
    expect(datos.creadas).toBe(55);
    expect(contadores(e1, ALMUERZO).disponibles).toBe(5);
    expect(e1.reloj).toBe(e0.reloj + 1);
    expect(e1.eventos).toHaveLength(e0.eventos.length + 1);
    expect(e1.siguienteFicticio).toBe(56);
    expect(e1.beneficiarios.some((b) => b.codigo === "20270001F")).toBe(true);
    expect(comprobarInvariantes(e1)).toEqual([]);
    const segunda = exito(simularAltaDemanda(e1, { servicioId: ALMUERZO }));
    expect(segunda.datos.creadas).toBe(0);
    expect(segunda.estado).toBe(e1);
    rechazo(simularAltaDemanda(e0, { servicioId: "hoy-cena" }), "SERVICIO_NO_ABIERTO");
  });
});
