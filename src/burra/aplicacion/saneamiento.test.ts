import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EstadoBurra } from "../dominio/tipos";

/** Estado editable a mano en las pruebas (como quien altera el localStorage). */
type Editable = Omit<EstadoBurra, "buses" | "preferencias"> & {
  buses: Array<{ id: string; rutaId: string }>;
  preferencias: { rutaId: string; paraderoId: string; favorito: string | null };
};

/**
 * Datos guardados con la forma correcta pero con contenido imposible (unidad con
 * ruta desconocida, ruta o paradero de preferencias inexistentes): al hidratar se
 * sanea y ninguna consulta lanza ni deja al estudiante en un falso «Sin servicio».
 */
async function cargarCon(alterar: (estado: Editable) => void) {
  vi.resetModules();
  localStorage.clear();
  const semilla = await import("../datos/semilla");
  const estado = semilla.crearEstadoInicial() as unknown as Editable;
  alterar(estado);
  localStorage.setItem("uni-burra-v2", JSON.stringify({ state: estado, version: 3 }));
  const m = await import("./index");
  await m.almacen.persist.rehydrate();
  return m;
}

describe("saneamiento del estado guardado", () => {
  beforeEach(() => localStorage.clear());

  it("unidad con ruta desconocida: vuelve a la semilla y las consultas no lanzan", async () => {
    const m = await cargarCon((e) => {
      e.buses[2].rutaId = "ruta-que-no-existe";
    });
    const e = m.almacen.getState();
    expect(() => m.selectores.flota(e)).not.toThrow();
    expect(e.buses.every((b) => m.RUTAS.some((r) => r.id === b.rutaId))).toBe(true);
    expect(e.buses.some((b) => b.id === m.BUS_DEMO_ID)).toBe(true);
  });

  it("un elemento null dentro de la flota: vuelve a la semilla sin lanzar", async () => {
    const m = await cargarCon((e) => {
      (e.buses as unknown[]).push(null);
    });
    const e = m.almacen.getState();
    expect(e.buses.every((b) => b !== null)).toBe(true);
    expect(() => m.selectores.flota(e)).not.toThrow();
  });

  it("reemplazo con una unidad inexistente: la incidencia queda sin reemplazo", async () => {
    const m = await cargarCon((e) => {
      e.incidencias = [
        { ...e.incidencias[0], id: "inc-x", estado: "EN_REVISION", busReemplazoId: "u99" },
        ...e.incidencias,
      ];
    });
    const e = m.almacen.getState();
    const inc = e.incidencias.find((i) => i.id === "inc-x");
    expect(inc).toBeDefined();
    expect(inc?.busReemplazoId).toBeUndefined();
    expect(e.incidencias.length).toBe(2);
  });

  it("elementos null o no objeto en incidencias y avisos: se descartan sin lanzar", async () => {
    const m = await cargarCon((e) => {
      (e.incidencias as unknown[]).push(null, 7);
      (e.avisos as unknown[]).unshift(null, "x");
    });
    const e = m.almacen.getState();
    expect(e.incidencias.every((i) => i !== null && typeof i === "object")).toBe(true);
    expect(e.avisos.every((a) => a !== null && typeof a === "object")).toBe(true);
    expect(e.incidencias.length).toBe(1);
    expect(() => m.selectores.flota(e)).not.toThrow();
  });

  it("sin la unidad del conductor (03): vuelve a la semilla", async () => {
    const m = await cargarCon((e) => {
      e.buses = e.buses.filter((b) => b.id !== "u03");
    });
    expect(m.almacen.getState().buses.some((b) => b.id === m.BUS_DEMO_ID)).toBe(true);
  });

  it("ruta y paradero de preferencias inexistentes: se reparan y hay ETA y cambio de paradero", async () => {
    const m = await cargarCon((e) => {
      e.preferencias.rutaId = "invalida";
      e.preferencias.paraderoId = "sjl-6";
      e.preferencias.favorito = "zzz";
    });
    const e = m.almacen.getState();
    const ruta = m.RUTAS.find((r) => r.id === e.preferencias.rutaId);
    expect(ruta).toBeDefined();
    expect(ruta!.paraderos.some((p) => p.id === e.preferencias.paraderoId)).toBe(true);
    expect(e.preferencias.favorito).toBeNull();
    const proximo = m.selectores.proximoBus(e, ruta!.id, e.preferencias.paraderoId, e.preferencias.sentido);
    expect(proximo.tipo).not.toBe("SIN_SERVICIO");
    expect(m.acciones.seleccionarParadero(ruta!.paraderos[1].id).ok).toBe(true);
  });

  it("paradero de otra ruta: se ajusta a uno de la ruta guardada", async () => {
    const m = await cargarCon((e) => {
      e.preferencias.rutaId = "carabayllo";
      e.preferencias.paraderoId = "sjl-6";
    });
    const e = m.almacen.getState();
    const ruta = m.RUTAS.find((r) => r.id === e.preferencias.rutaId)!;
    expect(ruta.paraderos.some((p) => p.id === e.preferencias.paraderoId)).toBe(true);
  });

  it("datos válidos: se conservan tal cual (misma referencia de estado)", async () => {
    const m = await cargarCon((e) => {
      e.reloj = e.reloj + 120;
    });
    const antes = m.almacen.getState();
    await m.almacen.persist.rehydrate();
    expect(m.almacen.getState().reloj).toBe(antes.reloj);
    expect(m.almacen.getState().preferencias).toEqual(antes.preferencias);
  });

  it("migración segura desde versión anterior (v2 sin campos A3): hidrata sin errores con valores iniciales", async () => {
    vi.resetModules();
    localStorage.clear();
    const semilla = await import("../datos/semilla");
    const {
      turnoConductor: _t,
      avisoParadero: _a,
      mantenimientoFlota: _m,
      ...estadoViejo
    } = semilla.crearEstadoInicial();
    void _t;
    void _a;
    void _m;
    localStorage.setItem(
      "uni-burra-v2",
      JSON.stringify({ state: { ...estadoViejo, version: 2 }, version: 2 }),
    );
    const m = await import("./index");
    await m.almacen.persist.rehydrate();
    const e = m.almacen.getState();
    expect(e.turnoConductor.estado).toBe("INICIADO");
    expect(e.turnoConductor.busId).toBe(m.BUS_DEMO_ID);
    expect(e.avisoParadero).toBeNull();
    expect(m.selectores.flotaMantenimiento(e).filas).toHaveLength(9);
  });

  it("campos A3 dañados o incompletos: se reparan desde la semilla sin lanzar", async () => {
    const m = await cargarCon((e) => {
      (e as unknown as Record<string, unknown>).turnoConductor = { estado: "ROTO" };
      (e as unknown as Record<string, unknown>).avisoParadero = {
        rutaId: "invalida",
        paraderoId: "x",
        tipo: "EN_PARADERO",
        hora: 0,
      };
      (e as unknown as Record<string, unknown>).mantenimientoFlota = [];
    });
    const e = m.almacen.getState();
    expect(e.turnoConductor.estado).toBe("INICIADO");
    expect(e.avisoParadero).toBeNull();
    expect(e.mantenimientoFlota).toHaveLength(9);
    expect(() => m.selectores.flotaMantenimiento(e)).not.toThrow();
  });
});
