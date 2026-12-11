import { describe, expect, it } from "vitest";
import { BASE_ESPERA_PARADEROS, RUTAS, crearEstadoInicial } from "./semilla";
import { distanciaHaversine, posicionEnTrazado } from "../dominio/geometria";
import { resumenFlotaMantenimiento } from "../dominio/reglasFlota";
import { proximoBus } from "../dominio/simulador";

describe("Semilla coherente (§8 prueba 17)", () => {
  it("17. buses en rutas válidas, 0 <= avance < L, distanciaEnRuta creciente, paraderos < 30 m de posicionEnTrazado y u03 entre 6 y 8 min de Los Postes", () => {
    const estado = crearEstadoInicial();
    const rutasPorId = new Map(RUTAS.map((r) => [r.id, r]));

    expect(RUTAS).toHaveLength(4);
    expect(estado.buses).toHaveLength(9);

    for (const bus of estado.buses) {
      const ruta = rutasPorId.get(bus.rutaId);
      expect(ruta).toBeDefined();
      if (!ruta) continue;
      expect(bus.avance).toBeGreaterThanOrEqual(0);
      expect(bus.avance).toBeLessThan(ruta.longitud);
    }

    for (const ruta of RUTAS) {
      expect(ruta.paraderos.length).toBe(8);
      for (let i = 0; i < ruta.paraderos.length; i++) {
        const paradero = ruta.paraderos[i];
        if (i > 0) {
          expect(paradero.distanciaEnRuta).toBeGreaterThan(
            ruta.paraderos[i - 1].distanciaEnRuta,
          );
        }
        const posCalculada = posicionEnTrazado(ruta, paradero.distanciaEnRuta);
        const separacion = distanciaHaversine(paradero.posicion, posCalculada);
        expect(separacion).toBeLessThan(30);
      }
    }

    const prox = proximoBus(estado, "sjl", "sjl-6", "HACIA_UNI", RUTAS);
    expect(prox.tipo).toBe("EN_CAMINO");
    if (prox.tipo === "EN_CAMINO") {
      expect(prox.busId).toBe("u03");
      const minutos = prox.segundos / 60;
      expect(minutos).toBeGreaterThanOrEqual(6);
      expect(minutos).toBeLessThanOrEqual(8);
    }

    // Coherencia A3: Los Postes base (5 esperando, 2 llegando) y mantenimiento de las 9 unidades
    expect(BASE_ESPERA_PARADEROS["sjl-6"]).toEqual({ esperando: 5, llegando: 2 });
    const flotaMant = resumenFlotaMantenimiento(estado, RUTAS);
    expect(flotaMant.filas).toHaveLength(9);
    expect(flotaMant.unidadesDesviadas).toBe(1);
    expect(flotaMant.filas.find((f) => f.busId === "u05")?.consumoDesviado).toBe(true);
  });
});
