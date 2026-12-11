import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { crearAlmacen, useAlmacenSincronizado } from "./almacen";

/*
 * Estado guardado a prueba de daños (PLAN_DEMO_SIN_FALLOS §2): pase lo que pase
 * con localStorage, el almacén arranca con la semilla y la app sigue sin excepciones.
 */

type Demo = {
  valor: number;
  lista: string[];
  sumar: () => void;
};

const SEMILLA = { valor: 0, lista: ["a"] };

function nuevoAlmacen(clave: string, version = 3) {
  return crearAlmacen<Demo>(
    clave,
    (set) => ({
      ...SEMILLA,
      sumar: () => set((s) => ({ valor: s.valor + 1 })),
    }),
    { version },
  );
}

/** Monta el gancho y espera a que termine de recuperar lo guardado. */
async function hidratar(almacen: ReturnType<typeof nuevoAlmacen>) {
  const gancho = renderHook(() => useAlmacenSincronizado(almacen, { sincronizarVentanas: false }));
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  return gancho;
}

describe("almacén con lo guardado dañado", () => {
  let errores: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    errores = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    expect.soft(errores).not.toHaveBeenCalled();
  });

  it("JSON inválido: termina de cargar con la semilla (no se queda en «Cargando demo…»)", async () => {
    localStorage.setItem("r-corrupto", "{esto no es json");
    const almacen = nuevoAlmacen("r-corrupto");
    const { result, unmount } = await hidratar(almacen);
    expect(result.current).toBe(true);
    expect(almacen.getState().valor).toBe(0);
    expect(almacen.getState().lista).toEqual(["a"]);
    unmount();
  });

  it("versión vieja: arranca con la semilla sin errores en la consola", async () => {
    localStorage.setItem("r-vieja", JSON.stringify({ state: { valor: 50, lista: [] }, version: 1 }));
    const almacen = nuevoAlmacen("r-vieja", 3);
    const { result, unmount } = await hidratar(almacen);
    expect(result.current).toBe(true);
    expect(almacen.getState().valor).toBe(0);
    expect(JSON.parse(localStorage.getItem("r-vieja") ?? "{}").version).toBe(3);
    unmount();
  });

  it("faltan campos: descarta lo guardado y usa la semilla completa", async () => {
    localStorage.setItem("r-incompleto", JSON.stringify({ state: { valor: 9 }, version: 3 }));
    const almacen = nuevoAlmacen("r-incompleto");
    const { result, unmount } = await hidratar(almacen);
    expect(result.current).toBe(true);
    expect(almacen.getState()).toMatchObject(SEMILLA);
    unmount();
  });

  it("estado que no es un objeto (null, lista, texto): usa la semilla", async () => {
    for (const [i, estado] of [null, [1, 2], "hola", 7].entries()) {
      const clave = `r-forma-${i}`;
      localStorage.setItem(clave, JSON.stringify({ state: estado, version: 3 }));
      const almacen = nuevoAlmacen(clave);
      const { result, unmount } = await hidratar(almacen);
      expect(result.current).toBe(true);
      expect(almacen.getState()).toMatchObject(SEMILLA);
      unmount();
    }
  });

  it("un campo con otro tipo (número en vez de lista): usa la semilla", async () => {
    localStorage.setItem("r-tipo", JSON.stringify({ state: { valor: 2, lista: 5 }, version: 3 }));
    const almacen = nuevoAlmacen("r-tipo");
    await hidratar(almacen);
    expect(almacen.getState()).toMatchObject(SEMILLA);
  });

  it("ignora claves extrañas y conserva las funciones", async () => {
    localStorage.setItem(
      "r-extra",
      JSON.stringify({ state: { valor: 4, lista: ["b"], sumar: "pirata", intruso: 1 }, version: 3 }),
    );
    const almacen = nuevoAlmacen("r-extra");
    await hidratar(almacen);
    expect(almacen.getState().valor).toBe(4);
    expect(almacen.getState().sumar).toBeTypeOf("function");
    expect("intruso" in almacen.getState()).toBe(false);
  });

  it("un campo que empieza indefinido puede faltar en lo guardado (JSON no guarda undefined)", async () => {
    type ConOpcional = { valor: number; opcional?: string };
    const almacen = crearAlmacen<ConOpcional>("r-opcional", () => ({ valor: 0, opcional: undefined }), { version: 3 });
    localStorage.setItem("r-opcional", JSON.stringify({ state: { valor: 8 }, version: 3 }));
    const { unmount } = renderHook(() => useAlmacenSincronizado(almacen, { sincronizarVentanas: false }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(almacen.getState().valor).toBe(8);
    unmount();
  });

  it("lo guardado válido se sigue recuperando", async () => {
    localStorage.setItem("r-valido", JSON.stringify({ state: { valor: 6, lista: ["x"] }, version: 3 }));
    const almacen = nuevoAlmacen("r-valido");
    await hidratar(almacen);
    expect(almacen.getState().valor).toBe(6);
    expect(almacen.getState().lista).toEqual(["x"]);
  });
});

describe("almacén cuando el navegador no deja guardar", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("getItem que lanza (modo privado): termina de cargar con la semilla", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("bloqueado", "SecurityError");
    });
    const almacen = nuevoAlmacen("r-get-lanza");
    const { result, unmount } = await hidratar(almacen);
    expect(result.current).toBe(true);
    expect(almacen.getState()).toMatchObject(SEMILLA);
    unmount();
  });

  it("setItem que lanza por cuota: la acción en curso se completa", async () => {
    const almacen = nuevoAlmacen("r-cuota");
    await hidratar(almacen);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("lleno", "QuotaExceededError");
    });
    expect(() => almacen.getState().sumar()).not.toThrow();
    expect(() => almacen.getState().sumar()).not.toThrow();
    expect(almacen.getState().valor).toBe(2);
  });

  it("si no se pudo guardar, al volver a hidratar no se pierde lo último", async () => {
    const almacen = nuevoAlmacen("r-cuota-memoria");
    await hidratar(almacen);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("lleno", "QuotaExceededError");
    });
    almacen.getState().sumar();
    await almacen.persist.rehydrate();
    expect(almacen.getState().valor).toBe(1);
  });

  it("localStorage que no existe o lanza al pedirlo: funciona en memoria", async () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("deshabilitado", "SecurityError");
      },
    });
    try {
      const almacen = nuevoAlmacen("r-sin-storage");
      const { result, unmount } = await hidratar(almacen);
      expect(result.current).toBe(true);
      expect(() => almacen.getState().sumar()).not.toThrow();
      expect(almacen.getState().valor).toBe(1);
      unmount();
    } finally {
      if (original) Object.defineProperty(window, "localStorage", original);
    }
  });
});
