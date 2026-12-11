import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BUS_DEMO_ID, acciones, almacen } from "@/burra/aplicacion";
import { PantallaAdminIndicadores } from "./PantallaAdminIndicadores";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

async function prepararAlmacen() {
  localStorage.clear();
  acciones.reiniciarDemo();
  await act(async () => {
    await almacen.persist.rehydrate();
  });
}

describe("PantallaAdminIndicadores (Transporte — La Burra UNI)", () => {
  let espiaError: ReturnType<typeof vi.spyOn>;
  let espiaWarn: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await prepararAlmacen();
    espiaError = vi.spyOn(console, "error").mockImplementation(() => {});
    espiaWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    espiaError.mockRestore();
    espiaWarn.mockRestore();
    acciones.reiniciarDemo();
  });

  it("muestra el estado semilla con rótulos simulados, sin NaN/undefined/null y sin avisos de consola", () => {
    const { container } = render(<PantallaAdminIndicadores />);

    expect(screen.getByText("Indicadores de flota")).toBeInTheDocument();
    expect(screen.getByText(/Reloj simulado 06:40:00/)).toBeInTheDocument();
    expect(screen.getAllByText("Indicadores simulados").length).toBeGreaterThanOrEqual(6);

    const kpis = screen.getByLabelText("Indicadores operativos de la flota");
    expect(within(kpis).getByText("6")).toBeInTheDocument();
    expect(within(kpis).getByText("4 de 4 rutas activas")).toBeInTheDocument();
    expect(within(kpis).getByText("Sin retrasos activos en la flota")).toBeInTheDocument();
    expect(within(kpis).getByText("1 resuelta · 0 unidades afectadas")).toBeInTheDocument();
    expect(within(kpis).getByText("14")).toBeInTheDocument();

    expect(screen.getByText("Flota por estado")).toBeInTheDocument();
    expect(screen.getByText("Incidencias por tipo")).toBeInTheDocument();
    expect(screen.getByText("Estado por ruta")).toBeInTheDocument();
    expect(screen.getByText("Sin retrasos activos")).toBeInTheDocument();
    expect(screen.getByText(/Unidad 08, Unidad 09/)).toBeInTheDocument();

    expect(container.textContent).not.toMatch(/\b(undefined|NaN|null)\b/);
    expect(espiaError).not.toHaveBeenCalled();
    expect(espiaWarn).not.toHaveBeenCalled();
  });

  it("actualiza tarjetas, gráficos y reloj tras reportar falla, simular retraso, avanzar tics, resolver y reiniciar", async () => {
    const user = userEvent.setup();
    const { container } = render(<PantallaAdminIndicadores />);

    let idFalla = "";
    act(() => {
      const resFalla = acciones.reportarFalla(BUS_DEMO_ID);
      if (resFalla.ok) idFalla = resFalla.incidencia.id;
      acciones.simularRetraso("u04", 5);
      acciones.simularDesvio("carabayllo");
      acciones.tic();
    });

    expect(screen.getByText(/Reloj simulado 06:40:15/)).toBeInTheDocument();

    const kpis = screen.getByLabelText("Indicadores operativos de la flota");
    expect(within(kpis).getByText("5")).toBeInTheDocument();
    expect(within(kpis).getByText("Unidad 04 · 5 min de demora")).toBeInTheDocument();
    expect(within(kpis).getByText("3")).toBeInTheDocument();
    expect(within(kpis).getByText("1 resuelta · 2 unidades afectadas")).toBeInTheDocument();

    const listaRetrasos = screen.getByLabelText("Unidades con retraso activo");
    expect(within(listaRetrasos).getByText(/Unidad 04 · San Juan de Lurigancho/)).toBeInTheDocument();

    const desgloseIncidencias = screen.getByLabelText("Desglose de incidencias por tipo");
    const filaAveria = within(desgloseIncidencias).getByText("Avería").closest("li");
    const filaRetraso = within(desgloseIncidencias).getByText("Retraso").closest("li");
    const filaDesvio = within(desgloseIncidencias).getByText("Desvío").closest("li");
    expect(filaAveria).toHaveTextContent("1 abierta · 0 resueltas");
    expect(filaRetraso).toHaveTextContent("1 abierta · 1 resuelta");
    expect(filaDesvio).toHaveTextContent("1 abierta · 0 resueltas");

    // Cancelar una ruta refleja su estado en la vista por ruta y en el desglose
    act(() => {
      acciones.simularCancelacion("ves");
    });
    expect(screen.getByText("Cancelada")).toBeInTheDocument();
    const filaCancelacion = within(desgloseIncidencias).getByText("Cancelación").closest("li");
    expect(filaCancelacion).toHaveTextContent("1 abierta · 0 resueltas");

    // Resolver la avería reduce incidencias abiertas y restaura la unidad en ruta
    act(() => {
      acciones.gestionarIncidencia(idFalla, "RESUELTA");
    });

    expect(within(kpis).getByText("6")).toBeInTheDocument();
    expect(within(kpis).getByText("3")).toBeInTheDocument();
    expect(within(kpis).getByText("2 resueltas · 1 unidad afectada")).toBeInTheDocument();

    // Controles de simulación en cabecera responden sin errores
    await user.click(screen.getByRole("button", { name: /Pausar/i }));
    expect(screen.getByRole("button", { name: /Reproducir/i })).toBeInTheDocument();

    // Reiniciar vuelve al estado semilla exacto
    act(() => {
      acciones.reiniciarDemo();
    });

    expect(screen.getByText(/Reloj simulado 06:40:00/)).toBeInTheDocument();
    expect(within(kpis).getByText("Sin retrasos activos en la flota")).toBeInTheDocument();
    expect(within(kpis).getByText("1 resuelta · 0 unidades afectadas")).toBeInTheDocument();
    expect(screen.getByText("Sin retrasos activos")).toBeInTheDocument();

    expect(container.textContent).not.toMatch(/\b(undefined|NaN|null)\b/);
    expect(espiaError).not.toHaveBeenCalled();
    expect(espiaWarn).not.toHaveBeenCalled();
  });

  it("maneja sin errores ni divisiones entre cero el estado sin incidencias y sin flota", () => {
    act(() => {
      almacen.setState((e) => ({
        ...e,
        incidencias: [],
      }));
    });

    const { container } = render(<PantallaAdminIndicadores />);
    expect(screen.getByText("Sin incidencias registradas")).toBeInTheDocument();
    expect(screen.getByText("0 abiertas · 0 resueltas en la sesión")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\b(undefined|NaN|null)\b/);

    act(() => {
      almacen.setState((e) => ({
        ...e,
        buses: [],
      }));
    });

    expect(screen.getByText("Sin unidades registradas")).toBeInTheDocument();
    expect(
      screen.getByText("No hay unidades disponibles para asignar como reemplazo."),
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\b(undefined|NaN|null)\b/);
    expect(espiaError).not.toHaveBeenCalled();
    expect(espiaWarn).not.toHaveBeenCalled();
  });
});
