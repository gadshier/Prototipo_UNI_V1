import { describe, expect, it } from "vitest";
import { comprobarInvariantes, contadores, estadoMostrado, ocupacionTurnos } from "@/comedor/dominio";
import { CARNET_DEMO, CODIGO_RESERVA_DEMO, crearSemilla } from "@/comedor/datos";

describe("semilla del Comedor", () => {
  const semilla = crearSemilla();

  it("1. cumple los invariantes y cuadra 500 = 60 + 320 + 120 en el almuerzo", () => {
    expect(comprobarInvariantes(semilla)).toEqual([]);
    const c = contadores(semilla, "hoy-almuerzo");
    expect(c.planificadas).toBe(500);
    expect(c.capacidad).toBe(500);
    expect(c.disponibles).toBe(60);
    expect(c.retenidas).toBe(320);
    expect(c.entregadas).toBe(120);
    expect(c.entregadasDigital).toBe(90);
    expect(c.entregadasConvencional).toBe(30);
    const libres = ocupacionTurnos(semilla, "hoy-almuerzo").reduce((s, t) => s + t.libres, 0);
    expect(libres).toBe(90);
    expect(libres).toBeGreaterThanOrEqual(c.disponibles);
  });

  it("reparte los turnos del almuerzo según la tabla", () => {
    const turnos = ocupacionTurnos(semilla, "hoy-almuerzo");
    expect(turnos.map((t) => t.ocupacion)).toEqual([125, 110, 100, 75]);
    expect(turnos.map((t) => t.libres)).toEqual([0, 15, 25, 50]);
    expect(turnos[0].lleno).toBe(true);
    const sinIdentificar = semilla.entregas.filter((e) => e.servicioId === "hoy-almuerzo" && !e.beneficiario);
    expect(sinIdentificar).toHaveLength(10);
  });

  it("es determinista y arranca como dice la especificación", () => {
    expect(crearSemilla()).toEqual(semilla);
    expect(semilla.reloj).toBe(12 * 60 + 25);
    expect(semilla.sesion).toBe("20260001B");
    expect(semilla.servicioEnCursoId).toBe("hoy-almuerzo");
    expect(semilla.beneficiarios.find((b) => b.codigo === "20260001B")?.nombre).toBe("Andrea Torres");
    expect(semilla.reservas.some((r) => r.beneficiario === "20260001B")).toBe(false);
    expect(semilla.intenciones).toEqual([]);
    expect(semilla.eventos).toHaveLength(12);
    expect(semilla.siguienteFicticio).toBe(1);
    expect(semilla.avisoLiberadas).toBeNull();
    const espera = semilla.espera.filter((e) => e.servicioId === "hoy-almuerzo" && e.estado === "EN_ESPERA");
    expect(espera).toHaveLength(3);
  });

  it("los códigos siguen los formatos y siguienteReserva va después del último", () => {
    for (const r of semilla.reservas) expect(r.codigo).toMatch(/^R-\d{6}$/);
    for (const b of semilla.beneficiarios) expect(b.codigo).toMatch(/^\d{8}[A-Z]$/);
    const ultimo = Math.max(...semilla.reservas.map((r) => Number(r.codigo.slice(2))));
    expect(semilla.siguienteReserva).toBe(ultimo + 1);
    for (const e of semilla.entregas) expect(e.hora).toBeLessThanOrEqual(semilla.reloj);
    for (const e of semilla.eventos) expect(e.hora).toBeLessThanOrEqual(semilla.reloj);
  });

  it("una de cada cinco reservas del almuerzo es para llevar", () => {
    const almuerzo = semilla.reservas.filter((r) => r.servicioId === "hoy-almuerzo");
    almuerzo.forEach((r, i) => expect(r.modalidad).toBe(i % 5 === 4 ? "LLEVAR" : "COMEDOR"));
  });

  it("las constantes demo apuntan a reservas CONFIRMADAS del turno 12:30, ninguna de Andrea", () => {
    const porCodigo = semilla.reservas.find((r) => r.codigo === CODIGO_RESERVA_DEMO);
    expect(porCodigo?.estado).toBe("CONFIRMADA");
    expect(porCodigo?.turnoId).toBe("hoy-almuerzo-t2");
    expect(porCodigo?.beneficiario).not.toBe("20260001B");
    const porCarnet = semilla.reservas.find((r) => r.beneficiario === CARNET_DEMO && r.servicioId === "hoy-almuerzo");
    expect(porCarnet?.estado).toBe("CONFIRMADA");
    expect(porCarnet?.turnoId).toBe("hoy-almuerzo-t2");
    expect(CARNET_DEMO).not.toBe("20260001B");
    expect(CARNET_DEMO).not.toBe(porCodigo?.beneficiario);
  });

  it("estados de los demás servicios", () => {
    expect(estadoMostrado(semilla, "hoy-desayuno")).toBe("CERRADO");
    expect(estadoMostrado(semilla, "hoy-cena")).toBe("PLANIFICADO");
    for (const id of ["manana-desayuno", "manana-almuerzo", "manana-cena"]) {
      expect(estadoMostrado(semilla, id)).toBe("PLANIFICADO");
      expect(contadores(semilla, id).retenidas + contadores(semilla, id).entregadas).toBe(0);
    }
    const desayuno = contadores(semilla, "hoy-desayuno");
    expect(desayuno.entregadasDigital).toBe(250);
    expect(desayuno.entregadasConvencional).toBe(32);
    expect(desayuno.noShow).toBe(12);
    // Por la fórmula de §3.3 (las vencidas no restan): 300 − 0 − 282 = 18.
    expect(desayuno.disponibles).toBe(18);
    expect(ocupacionTurnos(semilla, "hoy-cena").map((t) => t.turno.capacidad)).toEqual([140, 140, 140]);
  });
});
