import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { CLAVE_REINICIO, anunciarReinicio, clavesAbiertas, crearAlmacen, useAlmacenSincronizado } from "./almacen";
import { reiniciarAlmacenamientoParaPruebas } from "./almacenamientoSeguro";
import { reiniciarYRecargar } from "./reinicioDemo";

/*
 * T0d: reinicio entre ventanas, `null` dañado, ida y vuelta (F5), escrituras
 * espaciadas y un solo oyente `storage` por almacén.
 */

type Bus = { id: string; estado: string; posicion: { x: number; y: number } };
type Aviso = { servicioId: string; hora: number };

/** Forma parecida a la de Comedor y La Burra: listas, objetos anidados, números y un campo que empieza en `null`. */
type Demo = {
  version: number;
  reloj: number;
  reproduciendo: boolean;
  buses: Bus[];
  preferencias: { rutaId: string | null; favoritos: string[] };
  avisoLiberadas: Aviso | null;
  siguienteId: number;
  avanzar: () => void;
  reportarFalla: (id: string) => void;
  liberar: () => void;
  limpiarAviso: () => void;
  elegirRuta: (id: string | null) => void;
  reiniciarDemo: () => void;
};

function semilla() {
  return {
    version: 2,
    reloj: 0,
    reproduciendo: true,
    buses: [
      { id: "B1", estado: "EN_RUTA", posicion: { x: 0, y: 0 } },
      { id: "B2", estado: "EN_RUTA", posicion: { x: 5, y: 5 } },
    ],
    preferencias: { rutaId: "R1", favoritos: [] as string[] },
    avisoLiberadas: null as Aviso | null,
    siguienteId: 1,
  };
}

function nuevoDemo(clave: string, guardarCadaMs?: number) {
  return crearAlmacen<Demo>(
    clave,
    (set) => ({
      ...semilla(),
      avanzar: () =>
        set((s) => ({
          reloj: s.reloj + 1,
          buses: s.buses.map((b) => ({ ...b, posicion: { x: b.posicion.x + 1, y: b.posicion.y } })),
        })),
      reportarFalla: (id) =>
        set((s) => ({
          buses: s.buses.map((b) => (b.id === id ? { ...b, estado: "AVERIADO" } : b)),
          siguienteId: s.siguienteId + 1,
        })),
      liberar: () => set((s) => ({ avisoLiberadas: { servicioId: "S1", hora: s.reloj } })),
      limpiarAviso: () => set({ avisoLiberadas: null }),
      elegirRuta: (id) => set((s) => ({ preferencias: { ...s.preferencias, rutaId: id } })),
      reiniciarDemo: () => set(semilla()),
    }),
    { version: 2, guardarCadaMs },
  );
}

async function esperar() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

async function montar(almacen: ReturnType<typeof nuevoDemo>, sincronizarVentanas = false) {
  const gancho = renderHook(() => useAlmacenSincronizado(almacen, { sincronizarVentanas }));
  await esperar();
  return gancho;
}

/** Simula que otra ventana cambia localStorage: escribe el valor y envía el evento `storage`. */
function desdeOtraVentana(key: string | null, newValue: string | null) {
  if (key !== null && newValue !== null) localStorage.setItem(key, newValue);
  if (key !== null && newValue === null) localStorage.removeItem(key);
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: localStorage }));
  });
}

let errores: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  reiniciarAlmacenamientoParaPruebas();
  errores = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  reiniciarAlmacenamientoParaPruebas();
  expect.soft(errores).not.toHaveBeenCalled();
});

describe("ida y vuelta (F5 a mitad de la demo)", () => {
  it("tras varias acciones, una ventana nueva recupera exactamente el mismo estado", async () => {
    const antes = nuevoDemo("uni-ida-vuelta");
    const { unmount } = await montar(antes);
    const s = antes.getState();
    s.avanzar();
    s.reportarFalla("B2");
    s.liberar();
    s.elegirRuta(null); // un campo anidado que pasa a null
    s.avanzar();
    const esperado = JSON.parse(JSON.stringify(antes.getState()));
    unmount();

    // «F5»: un almacén nuevo con la misma clave (la página se vuelve a cargar).
    const despues = nuevoDemo("uni-ida-vuelta");
    await montar(despues);
    expect(JSON.parse(JSON.stringify(despues.getState()))).toEqual(esperado);
    expect(despues.getState().avisoLiberadas).toEqual({ servicioId: "S1", hora: 1 });
  });

  it("un campo que empieza en null y vuelve a null se sigue aceptando", async () => {
    const antes = nuevoDemo("uni-ida-vuelta-null");
    const { unmount } = await montar(antes);
    antes.getState().liberar();
    antes.getState().limpiarAviso();
    antes.getState().avanzar();
    unmount();
    const despues = nuevoDemo("uni-ida-vuelta-null");
    await montar(despues);
    expect(despues.getState().reloj).toBe(1);
    expect(despues.getState().avisoLiberadas).toBeNull();
  });

  it("con escrituras espaciadas, el F5 (pagehide) guarda lo último", async () => {
    vi.useFakeTimers();
    const antes = nuevoDemo("uni-ida-vuelta-espaciada", 5000);
    antes.persist.rehydrate();
    const dejar = renderHook(() => useAlmacenSincronizado(antes, { sincronizarVentanas: false }));
    for (let i = 0; i < 3; i++) antes.getState().avanzar();
    window.dispatchEvent(new Event("pagehide"));
    dejar.unmount();
    vi.useRealTimers();
    expect(JSON.parse(localStorage.getItem("uni-ida-vuelta-espaciada") ?? "{}").state.reloj).toBe(3);
  });
});

describe("lo guardado con null donde no corresponde", () => {
  it("rechaza null en campos cuyo valor inicial no es null y borra la clave dañada", async () => {
    localStorage.setItem(
      "uni-nulos",
      JSON.stringify({ state: { ...semilla(), reloj: 9, buses: null, preferencias: null }, version: 2 }),
    );
    const almacen = nuevoDemo("uni-nulos");
    const { result } = await montar(almacen);
    expect(result.current).toBe(true);
    expect(almacen.getState().reloj).toBe(0);
    expect(almacen.getState().buses).toHaveLength(2);
    expect(localStorage.getItem("uni-nulos")).toBeNull();
  });

  it("si no había nada guardado no borra nada ajeno", async () => {
    localStorage.setItem("uni-ajena", "1");
    await montar(nuevoDemo("uni-vacio"));
    expect(localStorage.getItem("uni-ajena")).toBe("1");
  });
});

describe("reinicio hecho en otra ventana (aunque no sincronice ventanas)", () => {
  it("si otra ventana borra la clave (reiniciar=1, recuperación), vuelve a la semilla y la guarda", async () => {
    const almacen = nuevoDemo("uni-borrado");
    await montar(almacen, false);
    almacen.getState().reportarFalla("B1");
    almacen.getState().avanzar();
    desdeOtraVentana("uni-borrado", null);
    expect(almacen.getState().reloj).toBe(0);
    expect(almacen.getState().buses[0].estado).toBe("EN_RUTA");
    // Su siguiente escritura es la semilla, no el estado viejo.
    expect(JSON.parse(localStorage.getItem("uni-borrado") ?? "{}").state.reloj).toBe(0);
  });

  it("localStorage.clear() en otra ventana (key null) también vuelve a la semilla", async () => {
    const almacen = nuevoDemo("uni-clear");
    await montar(almacen, false);
    almacen.getState().avanzar();
    desdeOtraVentana(null, null);
    expect(almacen.getState().reloj).toBe(0);
  });

  it("«Reiniciar demo» en otra ventana (época) reinicia solo los almacenes que esa ventana tenía abiertos", async () => {
    const burra = nuevoDemo("uni-epoca-burra", 5000);
    const otro = nuevoDemo("uni-epoca-otro");
    await montar(burra, false);
    await montar(otro, true);
    burra.getState().avanzar();
    otro.getState().avanzar();
    desdeOtraVentana(CLAVE_REINICIO, JSON.stringify({ claves: ["uni-epoca-burra"], t: 1 }));
    expect(burra.getState().reloj).toBe(0);
    expect(otro.getState().reloj).toBe(1);
    // La semilla se escribe al instante aunque el almacén espacie sus escrituras.
    expect(JSON.parse(localStorage.getItem("uni-epoca-burra") ?? "{}").state.reloj).toBe(0);
  });

  it("una época dañada o borrada no hace nada", async () => {
    const almacen = nuevoDemo("uni-epoca-mala");
    await montar(almacen, false);
    almacen.getState().avanzar();
    desdeOtraVentana(CLAVE_REINICIO, "{no es json");
    desdeOtraVentana(CLAVE_REINICIO, null);
    expect(almacen.getState().reloj).toBe(1);
  });

  it("sin sincronizar, los cambios normales de otra ventana se siguen ignorando", async () => {
    const almacen = nuevoDemo("uni-sin-sync");
    await montar(almacen, false);
    desdeOtraVentana("uni-sin-sync", JSON.stringify({ state: { ...semilla(), reloj: 50 }, version: 2 }));
    expect(almacen.getState().reloj).toBe(0);
  });

  it("anunciarReinicio escribe la época con los almacenes abiertos en esta ventana", async () => {
    const almacen = nuevoDemo("uni-anuncio");
    const { unmount } = await montar(almacen, false);
    expect(clavesAbiertas()).toContain("uni-anuncio");
    anunciarReinicio();
    expect(JSON.parse(localStorage.getItem(CLAVE_REINICIO) ?? "{}").claves).toContain("uni-anuncio");
    unmount();
    expect(clavesAbiertas()).not.toContain("uni-anuncio");
  });

  it("reiniciarYRecargar en esta ventana sigue bloqueando el estado viejo (escrituras detenidas)", async () => {
    const almacen = nuevoDemo("uni-recarga");
    await montar(almacen, false);
    almacen.getState().avanzar();
    reiniciarYRecargar("/", () => {});
    almacen.getState().avanzar();
    expect(localStorage.getItem("uni-recarga")).toBeNull();
  });
});

describe("un solo oyente storage por almacén", () => {
  it("dos componentes con el mismo almacén registran un único oyente y rehidratan una vez", async () => {
    const espia = vi.spyOn(window, "addEventListener");
    const almacen = nuevoDemo("uni-duplicado");
    const a = await montar(almacen, true);
    const b = await montar(almacen, true);
    expect(espia.mock.calls.filter(([tipo]) => tipo === "storage")).toHaveLength(1);
    const rehidratar = vi.spyOn(almacen.persist, "rehydrate");
    desdeOtraVentana("uni-duplicado", JSON.stringify({ state: { ...semilla(), reloj: 7 }, version: 2 }));
    expect(rehidratar).toHaveBeenCalledTimes(1);
    await esperar();
    expect(almacen.getState().reloj).toBe(7);
    a.unmount();
    // Sigue escuchando mientras quede uno montado.
    desdeOtraVentana("uni-duplicado", null);
    expect(almacen.getState().reloj).toBe(0);
    b.unmount();
    expect(clavesAbiertas()).not.toContain("uni-duplicado");
  });

  it("si uno sincroniza y otro no, se sincroniza mientras el que sincroniza esté montado", async () => {
    const almacen = nuevoDemo("uni-mixto");
    await montar(almacen, false);
    const sincroniza = await montar(almacen, true);
    desdeOtraVentana("uni-mixto", JSON.stringify({ state: { ...semilla(), reloj: 3 }, version: 2 }));
    await esperar();
    expect(almacen.getState().reloj).toBe(3);
    sincroniza.unmount();
    desdeOtraVentana("uni-mixto", JSON.stringify({ state: { ...semilla(), reloj: 8 }, version: 2 }));
    await esperar();
    expect(almacen.getState().reloj).toBe(3);
  });
});
