import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PAUSA_TRAS_FALLO_MS,
  borrarDemosGuardadas,
  detenerEscrituras,
  escribirEspaciado,
  escribirTexto,
  leerTexto,
  reiniciarAlmacenamientoParaPruebas,
} from "./almacenamientoSeguro";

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

describe("escrituras espaciadas", () => {
  it("muchos cambios seguidos = una sola escritura con el último valor", () => {
    const escribir = vi.spyOn(Storage.prototype, "setItem");
    for (let i = 1; i <= 10; i++) escribirEspaciado("uni-x", String(i), 5000);
    expect(escribir).not.toHaveBeenCalled();
    // Lo pendiente se lee igual (una nueva hidratación no ve un estado viejo).
    expect(leerTexto("uni-x")).toBe("10");
    vi.advanceTimersByTime(5000);
    expect(escribir).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("uni-x")).toBe("10");
  });

  it("al ocultar la página o cerrarla se escribe lo pendiente", () => {
    escribirEspaciado("uni-a", "1", 5000);
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(localStorage.getItem("uni-a")).toBe("1");
    escribirEspaciado("uni-b", "2", 5000);
    window.dispatchEvent(new Event("pagehide"));
    expect(localStorage.getItem("uni-b")).toBe("2");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  });

  it("sin espaciado (0) escribe al instante", () => {
    escribirEspaciado("uni-y", "v", 0);
    expect(localStorage.getItem("uni-y")).toBe("v");
  });

  it("detenerEscrituras descarta lo pendiente y borrar también lo quita", () => {
    escribirEspaciado("uni-p", "viejo", 5000);
    detenerEscrituras();
    vi.advanceTimersByTime(5000);
    expect(localStorage.getItem("uni-p")).toBeNull();
    reiniciarAlmacenamientoParaPruebas();
    escribirEspaciado("uni-q", "viejo", 5000);
    expect(borrarDemosGuardadas()).toContain("uni-q");
    vi.advanceTimersByTime(5000);
    expect(leerTexto("uni-q")).toBeNull();
  });
});

describe("tras un fallo de escritura", () => {
  it("no reintenta en cada tic: espera la pausa y sigue en memoria", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const escribir = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("lleno", "QuotaExceededError");
    });
    for (let i = 0; i < 20; i++) escribirTexto("uni-cuota", String(i));
    expect(escribir).toHaveBeenCalledTimes(1);
    expect(leerTexto("uni-cuota")).toBe("19");
    escribir.mockRestore();
    vi.advanceTimersByTime(PAUSA_TRAS_FALLO_MS);
    escribirTexto("uni-cuota", "20");
    expect(localStorage.getItem("uni-cuota")).toBe("20");
  });
});

describe("bandera de escrituras detenidas", () => {
  it("se restablece si la página vuelve desde la caché del navegador (pageshow persisted)", () => {
    detenerEscrituras();
    escribirTexto("uni-z", "1");
    expect(localStorage.getItem("uni-z")).toBeNull();
    const evento = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(evento, "persisted", { value: true });
    window.dispatchEvent(evento);
    escribirTexto("uni-z", "2");
    expect(localStorage.getItem("uni-z")).toBe("2");
  });

  it("un pageshow normal (no desde la caché) no la restablece", () => {
    detenerEscrituras();
    const evento = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(evento, "persisted", { value: false });
    window.dispatchEvent(evento);
    escribirTexto("uni-w", "1");
    expect(localStorage.getItem("uni-w")).toBeNull();
  });
});
