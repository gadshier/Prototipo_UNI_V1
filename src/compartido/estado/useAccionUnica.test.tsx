import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StrictMode, type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { useAccionUnica } from "./useAccionUnica";

describe("useAccionUnica", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("un doble clic ejecuta la acción una sola vez", () => {
    const accion = vi.fn();
    const { result } = renderHook(() => useAccionUnica(accion));
    act(() => {
      result.current.ejecutar("a");
      result.current.ejecutar("b");
      result.current.ejecutar("c");
    });
    expect(accion).toHaveBeenCalledTimes(1);
    expect(accion).toHaveBeenCalledWith("a");
    expect(result.current.ocupado).toBe(true);
  });

  it("pasada la espera, vuelve a aceptar clics", () => {
    const accion = vi.fn();
    const { result } = renderHook(() => useAccionUnica(accion, { esperaMs: 400 }));
    act(() => {
      result.current.ejecutar();
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.ocupado).toBe(false);
    act(() => {
      result.current.ejecutar();
    });
    expect(accion).toHaveBeenCalledTimes(2);
  });

  it("si la acción devuelve una promesa, espera a que termine", async () => {
    let terminar = () => {};
    const accion = vi.fn(() => new Promise<void>((r) => (terminar = r)));
    const { result } = renderHook(() => useAccionUnica(accion, { esperaMs: 100 }));
    act(() => {
      result.current.ejecutar();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      result.current.ejecutar();
    });
    expect(accion).toHaveBeenCalledTimes(1);
    await act(async () => {
      terminar();
      await Promise.resolve();
      vi.advanceTimersByTime(0);
    });
    expect(result.current.ocupado).toBe(false);
  });

  it("si la acción lanza, libera el bloqueo y deja pasar el error", () => {
    const accion = vi.fn(() => {
      throw new Error("falló");
    });
    const { result } = renderHook(() => useAccionUnica(accion));
    let error: unknown;
    act(() => {
      try {
        result.current.ejecutar();
      } catch (e) {
        error = e;
      }
    });
    expect((error as Error).message).toBe("falló");
    expect(result.current.ocupado).toBe(false);
    act(() => {
      try {
        result.current.ejecutar();
      } catch {
        // se espera el mismo error
      }
    });
    expect(accion).toHaveBeenCalledTimes(2);
  });

  it("una promesa que nunca termina no deja el botón bloqueado: se libera al tiempo máximo", () => {
    const accion = vi.fn(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useAccionUnica(accion, { esperaMs: 100, maxEsperaMs: 3000 }));
    act(() => {
      result.current.ejecutar();
    });
    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(result.current.ocupado).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.ocupado).toBe(false);
    act(() => {
      result.current.ejecutar();
    });
    expect(accion).toHaveBeenCalledTimes(2);
  });

  it("por defecto el tiempo máximo es 10 s", () => {
    const { result } = renderHook(() => useAccionUnica(() => new Promise<void>(() => {})));
    act(() => {
      result.current.ejecutar();
    });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(result.current.ocupado).toBe(false);
  });

  it("una promesa vieja que termina tarde no libera la ejecución nueva", async () => {
    const terminar: Array<() => void> = [];
    const accion = vi.fn(() => new Promise<void>((r) => terminar.push(r)));
    const { result } = renderHook(() => useAccionUnica(accion, { esperaMs: 0, maxEsperaMs: 1000 }));
    act(() => {
      result.current.ejecutar();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      result.current.ejecutar();
    });
    expect(accion).toHaveBeenCalledTimes(2);
    await act(async () => {
      terminar[0]();
      await Promise.resolve();
      vi.advanceTimersByTime(0);
    });
    expect(result.current.ocupado).toBe(true);
    act(() => {
      result.current.ejecutar();
    });
    expect(accion).toHaveBeenCalledTimes(2);
  });

  it("una promesa rechazada también libera el botón", async () => {
    let fallar = () => {};
    const accion = vi.fn(
      () =>
        new Promise<void>((_, rechazar) => {
          fallar = () => rechazar(new Error("no"));
        }),
    );
    const { result } = renderHook(() => useAccionUnica(accion, { esperaMs: 0 }));
    let promesa: Promise<void> | undefined;
    act(() => {
      promesa = result.current.ejecutar();
    });
    await act(async () => {
      fallar();
      await promesa?.catch(() => {});
      vi.advanceTimersByTime(0);
    });
    expect(result.current.ocupado).toBe(false);
  });

  it("reconoce promesas que no son Promise (thenables)", () => {
    const thenable = { then: () => {} };
    const { result } = renderHook(() => useAccionUnica(() => thenable, { esperaMs: 0, maxEsperaMs: 500 }));
    act(() => {
      result.current.ejecutar();
    });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.ocupado).toBe(true);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.ocupado).toBe(false);
  });

  it("en StrictMode (doble montaje) funciona igual y se libera", () => {
    const accion = vi.fn();
    const envoltura = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    const { result } = renderHook(() => useAccionUnica(accion, { esperaMs: 200 }), { wrapper: envoltura });
    act(() => {
      result.current.ejecutar();
      result.current.ejecutar();
    });
    expect(accion).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current.ocupado).toBe(false);
  });

  it("al desmontar con un bloqueo activo no quedan temporizadores pendientes ni errores", () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result, unmount } = renderHook(() => useAccionUnica(() => new Promise<void>(() => {})));
    act(() => {
      result.current.ejecutar();
    });
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(errores).not.toHaveBeenCalled();
  });
});
