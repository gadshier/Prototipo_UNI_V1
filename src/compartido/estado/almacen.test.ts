import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  crearAlmacen,
  iniciarPersistencia,
  useAlmacenSincronizado,
} from "./almacen";

type Contador = {
  valor: number;
  sumar: () => void;
  reiniciar: () => void;
};

const CLAVE = "prueba-contador";

function nuevoAlmacen(clave = CLAVE) {
  return crearAlmacen<Contador>(clave, (set) => ({
    valor: 0,
    sumar: () => set((s) => ({ valor: s.valor + 1 })),
    reiniciar: () => set({ valor: 0 }),
  }));
}

/** Simula lo que hace otra ventana: escribe en localStorage y dispara `storage`. */
function escribirDesdeOtraVentana(clave: string, valor: number) {
  const nuevo = JSON.stringify({ state: { valor }, version: 0 });
  localStorage.setItem(clave, nuevo);
  window.dispatchEvent(new StorageEvent("storage", { key: clave, newValue: nuevo }));
}

describe("crearAlmacen", () => {
  beforeEach(() => localStorage.clear());

  it("no lee localStorage al crearse (evita diferencias con el HTML estático)", () => {
    localStorage.setItem(CLAVE, JSON.stringify({ state: { valor: 7 }, version: 0 }));
    const almacen = nuevoAlmacen();
    expect(almacen.getState().valor).toBe(0);
  });

  it("guarda en localStorage al cambiar el estado", async () => {
    const almacen = nuevoAlmacen();
    await almacen.persist.rehydrate();
    almacen.getState().sumar();
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    expect(guardado.state.valor).toBe(1);
  });

  it("no guarda las funciones, solo los datos", async () => {
    const almacen = nuevoAlmacen();
    await almacen.persist.rehydrate();
    almacen.getState().sumar();
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    expect(Object.keys(guardado.state)).toEqual(["valor"]);
  });
});

describe("iniciarPersistencia", () => {
  let limpiar: (() => void) | undefined;
  beforeEach(() => localStorage.clear());
  afterEach(() => limpiar?.());

  it("recupera lo guardado al iniciar", async () => {
    localStorage.setItem(CLAVE, JSON.stringify({ state: { valor: 5 }, version: 0 }));
    const almacen = nuevoAlmacen();
    limpiar = iniciarPersistencia(almacen);
    await almacen.persist.rehydrate();
    expect(almacen.getState().valor).toBe(5);
    expect(almacen.getState().sumar).toBeTypeOf("function");
  });

  it("se actualiza cuando otra ventana cambia el mismo almacén", async () => {
    const almacen = nuevoAlmacen();
    limpiar = iniciarPersistencia(almacen);
    escribirDesdeOtraVentana(CLAVE, 42);
    await new Promise((r) => setTimeout(r, 0));
    expect(almacen.getState().valor).toBe(42);
  });

  it("ignora cambios de otras claves", async () => {
    const almacen = nuevoAlmacen();
    limpiar = iniciarPersistencia(almacen);
    escribirDesdeOtraVentana("otra-clave", 99);
    await new Promise((r) => setTimeout(r, 0));
    expect(almacen.getState().valor).toBe(0);
  });

  it("deja de escuchar al limpiar", async () => {
    const almacen = nuevoAlmacen();
    iniciarPersistencia(almacen)();
    escribirDesdeOtraVentana(CLAVE, 3);
    await new Promise((r) => setTimeout(r, 0));
    expect(almacen.getState().valor).toBe(0);
  });

  it("si otra ventana borra el almacén, vuelve al estado inicial", async () => {
    const almacen = nuevoAlmacen();
    limpiar = iniciarPersistencia(almacen);
    await almacen.persist.rehydrate();
    almacen.getState().sumar();
    localStorage.removeItem(CLAVE);
    window.dispatchEvent(new StorageEvent("storage", { key: CLAVE, newValue: null }));
    await new Promise((r) => setTimeout(r, 0));
    expect(almacen.getState().valor).toBe(0);
  });
});

describe("useAlmacenSincronizado", () => {
  beforeEach(() => localStorage.clear());

  it("hidrata al montar e informa cuando terminó", async () => {
    localStorage.setItem("prueba-gancho", JSON.stringify({ state: { valor: 9 }, version: 0 }));
    const almacen = nuevoAlmacen("prueba-gancho");
    const { result, unmount } = renderHook(() => useAlmacenSincronizado(almacen));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(result.current).toBe(true);
    expect(almacen.getState().valor).toBe(9);
    unmount();
  });

  it("por defecto se actualiza cuando otra ventana cambia el almacén", async () => {
    const almacen = nuevoAlmacen("prueba-gancho-ventanas");
    const { unmount } = renderHook(() => useAlmacenSincronizado(almacen));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    await act(async () => {
      escribirDesdeOtraVentana("prueba-gancho-ventanas", 11);
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(almacen.getState().valor).toBe(11);
    unmount();
  });

  it("con sincronizarVentanas: false hidrata pero no escucha otras ventanas", async () => {
    localStorage.setItem("prueba-gancho-solo", JSON.stringify({ state: { valor: 4 }, version: 0 }));
    const almacen = nuevoAlmacen("prueba-gancho-solo");
    const { result, unmount } = renderHook(() =>
      useAlmacenSincronizado(almacen, { sincronizarVentanas: false }),
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(result.current).toBe(true);
    expect(almacen.getState().valor).toBe(4);
    await act(async () => {
      escribirDesdeOtraVentana("prueba-gancho-solo", 77);
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(almacen.getState().valor).toBe(4);
    unmount();
  });
});
