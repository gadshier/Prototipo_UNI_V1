import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detenerEscrituras, escribirEspaciado, reiniciarAlmacenamientoParaPruebas } from "./almacenamientoSeguro";
// La forma pública, tal como la importa una pantalla.
import { volcarPendientes } from "@/compartido/estado";

beforeEach(() => {
  localStorage.clear();
  reiniciarAlmacenamientoParaPruebas();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  reiniciarAlmacenamientoParaPruebas();
});

describe("volcarPendientes (pública)", () => {
  it("escribe ya lo pendiente y el temporizador no vuelve a escribir", () => {
    const escribir = vi.spyOn(Storage.prototype, "setItem");
    escribirEspaciado("uni-a", "1", 5000);
    escribirEspaciado("uni-a", "2", 5000);
    escribirEspaciado("uni-b", "x", 5000);
    expect(localStorage.getItem("uni-a")).toBeNull();

    volcarPendientes();
    expect(localStorage.getItem("uni-a")).toBe("2");
    expect(localStorage.getItem("uni-b")).toBe("x");
    expect(escribir).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(10_000);
    expect(escribir).toHaveBeenCalledTimes(2);
  });

  it("sin nada pendiente no escribe", () => {
    const escribir = vi.spyOn(Storage.prototype, "setItem");
    volcarPendientes();
    expect(escribir).not.toHaveBeenCalled();
  });

  it("tras detener las escrituras (reinicio) no resucita el estado viejo", () => {
    escribirEspaciado("uni-a", "viejo", 5000);
    detenerEscrituras();
    volcarPendientes();
    vi.advanceTimersByTime(10_000);
    expect(localStorage.getItem("uni-a")).toBeNull();
  });
});
