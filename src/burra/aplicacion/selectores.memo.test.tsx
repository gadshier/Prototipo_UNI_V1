import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { acciones, almacen, selectores, useBurra } from "./index";

let renders = 0;

function Tablero() {
  renders++;
  const flota = useBurra((e) => selectores.flota(e));
  const prox = useBurra((e) =>
    selectores.proximoBus(e, "sjl", "sjl-6", "HACIA_UNI"),
  );
  const u03 = flota.find((b) => b.id === "u03")!;
  return (
    <div>
      <span data-testid="flota">{flota.length}</span>
      <span data-testid="avance">{u03.avance}</span>
      <span data-testid="eta">{prox.tipo === "EN_CAMINO" ? prox.segundos : prox.tipo}</span>
    </div>
  );
}

describe("selectores memorizados (§5)", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    renders = 0;
  });

  it("con el mismo estado y argumentos devuelven el mismo objeto", () => {
    const e = almacen.getState();
    expect(selectores.flota(e)).toBe(selectores.flota(e));
    expect(selectores.busesDeRuta(e, "sjl")).toBe(selectores.busesDeRuta(e, "sjl"));
    expect(selectores.busesDeRuta(e, "sjl")).not.toBe(selectores.busesDeRuta(e, "ves"));
    expect(selectores.proximoBus(e, "sjl", "sjl-6", "HACIA_UNI")).toBe(
      selectores.proximoBus(e, "sjl", "sjl-6", "HACIA_UNI"),
    );
    expect(selectores.etaPorParadero(e, "u03")).toBe(selectores.etaPorParadero(e, "u03"));
    expect(selectores.avisosDeRuta(e, "sjl")).toBe(selectores.avisosDeRuta(e, "sjl"));
    expect(selectores.incidencias(e, "ABIERTAS")).toBe(selectores.incidencias(e, "ABIERTAS"));
    expect(selectores.busesDisponiblesParaReemplazo(e)).toBe(
      selectores.busesDisponiblesParaReemplazo(e),
    );
    expect(selectores.indicadores(e)).toBe(selectores.indicadores(e));
    expect(selectores.historial(e, 5)).toBe(selectores.historial(e, 5));
    expect(selectores.historial(e, 5)).not.toBe(selectores.historial(e, 1));
    expect(selectores.paraderosConAvisos(e, "sjl")).toBe(
      selectores.paraderosConAvisos(e, "sjl"),
    );
    expect(selectores.flotaMantenimiento(e)).toBe(selectores.flotaMantenimiento(e));
  });

  it("un componente con useBurra(flota) y useBurra(proximoBus) renderiza sin bucle y se actualiza tras tic", () => {
    const { unmount } = render(<Tablero />);
    expect(screen.getByTestId("flota").textContent).toBe("9");
    const avanceAntes = Number(screen.getByTestId("avance").textContent);
    const etaAntes = Number(screen.getByTestId("eta").textContent);
    expect(renders).toBeLessThanOrEqual(2);

    act(() => {
      acciones.tic();
    });

    expect(Number(screen.getByTestId("avance").textContent)).toBeGreaterThan(avanceAntes);
    expect(Number(screen.getByTestId("eta").textContent)).toBeLessThan(etaAntes);
    expect(renders).toBeLessThanOrEqual(4);
    unmount();
  });
});
