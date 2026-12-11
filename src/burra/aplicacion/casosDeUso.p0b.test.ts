import { beforeEach, describe, expect, it } from "vitest";
import { acciones, almacen, fijarActor, selectores } from "./index";

function ticks(n: number): void {
  for (let i = 0; i < n; i++) acciones.tic();
}

function bus(id: string) {
  return selectores.flota(almacen.getState()).find((b) => b.id === id)!;
}

describe("Casos de uso P0, complementos de auditoría (T2c)", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    fijarActor("Transporte");
  });

  describe("señal", () => {
    it("la Unidad 08 (DETENIDO) tras 20 tics sigue mostrándose DETENIDO, no SIN_SENAL", () => {
      ticks(20);
      expect(bus("u08").estadoMostrado).toBe("DETENIDO");
      expect(bus("u08").segundosDesdeSenal).toBeLessThan(10);
    });

    it("los buses de una ruta cancelada no pasan a SIN_SENAL", () => {
      expect(acciones.simularCancelacion("sjl").ok).toBe(true);
      ticks(20);
      expect(bus("u03").estadoMostrado).toBe("EN_RUTA");
      expect(bus("u04").estadoMostrado).toBe("EN_RUTA");
    });

    it("ultimaSenal es múltiplo de 10 en todo bus que transmite", () => {
      ticks(7);
      for (const b of almacen.getState().buses.filter((x) => x.transmite)) {
        expect(b.ultimaSenal % 10).toBe(0);
      }
    });

    it("una avería larga resuelta vuelve a EN_RUTA sin pasar por SIN_SENAL", () => {
      const falla = acciones.reportarFalla("u03");
      if (!falla.ok) throw new Error("reportarFalla falló");
      ticks(20);
      expect(bus("u03").estadoMostrado).toBe("AVERIADO");
      expect(acciones.gestionarIncidencia(falla.incidencia.id, "RESUELTA").ok).toBe(true);
      expect(bus("u03").estadoMostrado).toBe("EN_RUTA");
    });

    it("iniciarViaje tras mucho tiempo detenido no deja la unidad SIN_SENAL", () => {
      ticks(20);
      expect(acciones.iniciarViaje("u08").ok).toBe(true);
      expect(bus("u08").estadoMostrado).toBe("EN_RUTA");
    });
  });

  describe("rechazos y transiciones", () => {
    it("reportarFalla y simularRetraso con la Unidad 08 (sin viaje) dan SIN_VIAJE", () => {
      const falla = acciones.reportarFalla("u08");
      expect(falla.ok === false && falla.motivo).toBe("SIN_VIAJE");
      const retraso = acciones.simularRetraso("u08", 3);
      expect(retraso.ok === false && retraso.motivo).toBe("SIN_VIAJE");
    });

    it("segunda cancelación de la misma ruta da TRANSICION_NO_PERMITIDA", () => {
      expect(acciones.simularCancelacion("sjl").ok).toBe(true);
      const segunda = acciones.simularCancelacion("sjl");
      expect(segunda.ok === false && segunda.motivo).toBe("TRANSICION_NO_PERMITIDA");
    });

    it("NO_EXISTE en publicarAviso, seleccionarRuta y reportarFalla", () => {
      const aviso = acciones.publicarAviso("Título", "Texto", "lima-norte", "INFORMATIVA");
      expect(aviso.ok === false && aviso.motivo).toBe("NO_EXISTE");
      const ruta = acciones.seleccionarRuta("lima-norte");
      expect(ruta.ok === false && ruta.motivo).toBe("NO_EXISTE");
      const falla = acciones.reportarFalla("u99");
      expect(falla.ok === false && falla.motivo).toBe("NO_EXISTE");
    });

    it("seleccionarRuta lleva al favorito cuando pertenece a la ruta nueva", () => {
      expect(acciones.seleccionarRuta("carabayllo").ok).toBe(true);
      expect(acciones.seleccionarParadero("carabayllo-3").ok).toBe(true);
      acciones.alternarFavorito();
      expect(acciones.seleccionarRuta("sjl").ok).toBe(true);
      expect(almacen.getState().preferencias.paraderoId).toBe("sjl-1");
      expect(acciones.seleccionarRuta("carabayllo").ok).toBe(true);
      expect(almacen.getState().preferencias.paraderoId).toBe("carabayllo-3");
    });

    it("una incidencia pasa directo de ABIERTA a RESUELTA", () => {
      const falla = acciones.reportarFalla("u03");
      if (!falla.ok) throw new Error("reportarFalla falló");
      expect(acciones.gestionarIncidencia(falla.incidencia.id, "RESUELTA").ok).toBe(true);
      const inc = almacen.getState().incidencias.find((i) => i.id === falla.incidencia.id)!;
      expect(inc.estado).toBe("RESUELTA");
      expect(bus("u03").estado).toBe("EN_RUTA");
    });

    it("asignarReemplazo comprueba incidencia y bus (NO_EXISTE) antes que la transición", () => {
      // inc-1 de la semilla está RESUELTA.
      const r = acciones.asignarReemplazo("inc-1", "u99");
      expect(r.ok === false && r.motivo).toBe("NO_EXISTE");
      const r2 = acciones.asignarReemplazo("inc-1", "u08");
      expect(r2.ok === false && r2.motivo).toBe("TRANSICION_NO_PERMITIDA");
      const r3 = acciones.asignarReemplazo("inc-404", "u08");
      expect(r3.ok === false && r3.motivo).toBe("NO_EXISTE");
    });
  });

  it("simularRetraso con minutos ≤ 0 se acota a 1 min: nunca deja retraso negativo", () => {
    expect(acciones.simularRetraso("u03", 0).ok).toBe(true);
    expect(almacen.getState().buses.find((b) => b.id === "u03")!.retrasoRestante).toBe(60);
    expect(acciones.simularRetraso("u04", -5).ok).toBe(true);
    expect(almacen.getState().buses.find((b) => b.id === "u04")!.retrasoRestante).toBe(60);
    expect(acciones.simularRetraso("u01", Number.NaN).ok).toBe(true);
    expect(almacen.getState().buses.find((b) => b.id === "u01")!.retrasoRestante).toBe(60);
  });

  it("los eventos se leen en lenguaje de persona, sin identificadores internos", () => {
    const falla = acciones.reportarFalla("u03");
    if (!falla.ok) throw new Error("reportarFalla falló");
    acciones.gestionarIncidencia(falla.incidencia.id, "EN_REVISION");
    acciones.asignarReemplazo(falla.incidencia.id, "u08");
    const cancel = acciones.simularCancelacion("ves");
    if (!cancel.ok) throw new Error("simularCancelacion falló");
    acciones.gestionarIncidencia(cancel.incidencia.id, "RESUELTA");
    acciones.gestionarIncidencia(falla.incidencia.id, "RESUELTA");

    const detalles = almacen.getState().eventos.map((e) => e.detalle);
    expect(detalles).toContain("Avería de la Unidad 03 pasó a En revisión.");
    expect(detalles).toContain("Avería de la Unidad 03 pasó a Resuelta.");
    expect(detalles).toContain(
      "Cancelación de la ruta Villa El Salvador (Ruta Sur) pasó a Resuelta.",
    );
    for (const d of detalles) {
      expect(d).not.toMatch(/\b(inc|avi)-\d+/);
      expect(d).not.toMatch(/\b[um]\d{2}\b/);
    }
  });
});
