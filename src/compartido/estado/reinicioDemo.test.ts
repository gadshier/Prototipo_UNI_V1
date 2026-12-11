import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { borrarDemosGuardadas, escribirTexto, leerTexto, reiniciarAlmacenamientoParaPruebas } from "./almacenamientoSeguro";
import { reiniciarYRecargar, urlSinReiniciar } from "./reinicioDemo";

describe("borrarDemosGuardadas", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarAlmacenamientoParaPruebas();
  });

  it("borra todas las claves uni-* y deja las demás", () => {
    localStorage.setItem("uni-comedor-v2", "{}");
    localStorage.setItem("uni-burra-v2", "{}");
    localStorage.setItem("uni-otra", "{}");
    localStorage.setItem("ajena", "1");
    const borradas = borrarDemosGuardadas();
    expect(borradas.sort()).toEqual(["uni-burra-v2", "uni-comedor-v2", "uni-otra"]);
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem("ajena")).toBe("1");
  });

  it("no lanza si el navegador no deja acceder", () => {
    vi.spyOn(Storage.prototype, "key").mockImplementation(() => {
      throw new DOMException("bloqueado", "SecurityError");
    });
    expect(() => borrarDemosGuardadas()).not.toThrow();
    vi.restoreAllMocks();
  });

  it("también borra lo que solo quedó en memoria (cuota llena)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("lleno", "QuotaExceededError");
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    escribirTexto("uni-comedor-v2", "x");
    expect(leerTexto("uni-comedor-v2")).toBe("x");
    vi.restoreAllMocks();
    borrarDemosGuardadas();
    expect(leerTexto("uni-comedor-v2")).toBeNull();
  });
});

describe("urlSinReiniciar", () => {
  it("devuelve null si no se pidió reiniciar", () => {
    expect(urlSinReiniciar("http://localhost:4723/comedor/estudiante/")).toBeNull();
    expect(urlSinReiniciar("http://localhost:4723/?reiniciar=0")).toBeNull();
  });

  it("quita el parámetro y conserva ruta, otros parámetros y ancla", () => {
    expect(urlSinReiniciar("http://localhost:4723/comedor/admin/?reiniciar=1")).toBe("/comedor/admin/");
    expect(urlSinReiniciar("http://x/burra/estudiante/?a=2&reiniciar=1&b=3#mapa")).toBe("/burra/estudiante/?a=2&b=3#mapa");
  });

  it("normaliza la doble barra inicial (no sale a otro servidor)", () => {
    expect(urlSinReiniciar("http://127.0.0.1:4723//comedor/admin/?reiniciar=1")).toBe("/comedor/admin/");
    expect(urlSinReiniciar("http://127.0.0.1:4723///x/?reiniciar=1#a")).toBe("/x/#a");
  });

  it("acepta valores equivalentes (true, si, sí, vacío)", () => {
    for (const valor of ["true", "si", "sí", ""]) {
      expect(urlSinReiniciar(`http://x/?reiniciar=${encodeURIComponent(valor)}`)).toBe("/");
    }
  });
});

describe("reiniciarYRecargar", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarAlmacenamientoParaPruebas();
  });
  afterEach(() => reiniciarAlmacenamientoParaPruebas());

  it("borra lo guardado, detiene escrituras y navega con recarga", () => {
    localStorage.setItem("uni-burra-v2", "{}");
    const navegar = vi.fn();
    reiniciarYRecargar("/", navegar);
    expect(localStorage.getItem("uni-burra-v2")).toBeNull();
    expect(navegar).toHaveBeenCalledWith("/");
    // Una acción en curso (el reloj de La Burra) ya no vuelve a guardar el estado viejo.
    escribirTexto("uni-burra-v2", "viejo");
    expect(localStorage.getItem("uni-burra-v2")).toBeNull();
  });

  it("no lanza aunque navegar falle, y entonces vuelve a permitir guardar", () => {
    expect(() =>
      reiniciarYRecargar("/", () => {
        throw new Error("no implementado");
      }),
    ).not.toThrow();
    escribirTexto("uni-burra-v2", "nuevo");
    expect(localStorage.getItem("uni-burra-v2")).toBe("nuevo");
  });
});
