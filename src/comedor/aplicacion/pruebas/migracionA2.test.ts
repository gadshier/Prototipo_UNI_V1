// @vitest-environment jsdom
// Añadido A2. Un estado guardado por la versión anterior (sin menús ni decisiones) se sigue aceptando
// sin perder lo hecho; la parte nueva arranca con su valor inicial y «Reiniciar demo» la borra.
import { beforeEach, describe, expect, it } from "vitest";
import { crearAlmacen } from "@/compartido/estado";
import { VERSION_SEMILLA, crearSemilla } from "@/comedor/datos";
import { accionesGestion, acciones, almacen, selectoresGestion } from "@/comedor/aplicacion";
import type { EstadoAlmacen } from "../almacen";

const CLAVE = almacen.persist.getOptions().name ?? "";
const PLATOS = { entrada: "", principal: "Ají de gallina", bebidaPostre: "Chicha morada" };

describe("migración segura de A2", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
  });

  it("lo guardado sin las claves nuevas no se descarta y las vistas nuevas funcionan", async () => {
    const viejo: Record<string, unknown> = { ...JSON.parse(JSON.stringify(crearSemilla())), reloj: 800 };
    delete viejo.menusPorFecha;
    delete viejo.decisionesNoRecogidos;
    localStorage.setItem(CLAVE, JSON.stringify({ state: viejo, version: VERSION_SEMILLA }));

    const nuevo = crearAlmacen<EstadoAlmacen>(
      CLAVE,
      (set) => ({ ...crearSemilla(), reiniciarDemo: () => set(crearSemilla()) }),
      { version: VERSION_SEMILLA },
    );
    await nuevo.persist.rehydrate();

    const e = nuevo.getState();
    expect(e.reloj).toBe(800);
    expect(selectoresGestion.noRecogidos(e)).toHaveLength(12);
    const semana = selectoresGestion.semanaMenus(e, "2026-11-23", "2026-11-23");
    expect(semana.filas).toHaveLength(3);
    expect(semana.filas[1].celdas[0].platos.principal).toBe("Locro de zapallo con pavita al horno y arroz");
  });

  it("lo nuevo se guarda y «Reiniciar demo» lo borra", () => {
    const r = accionesGestion.guardarMenu("2026-11-27", "CENA", "PUBLICAR", PLATOS, "2026-11-23");
    expect(r.ok).toBe(true);
    const codigo = selectoresGestion.noRecogidos(almacen.getState())[0].codigo;
    expect(accionesGestion.decidirNoRecogido(codigo, "FALTA_REGISTRADA").ok).toBe(true);
    expect(JSON.parse(localStorage.getItem(CLAVE) ?? "{}").state.menusPorFecha).toBeDefined();

    acciones.reiniciarDemo();
    expect(almacen.getState().menusPorFecha).toBeUndefined();
    expect(almacen.getState().decisionesNoRecogidos).toBeUndefined();
    expect(selectoresGestion.noRecogidos(almacen.getState())[0].estado).toBe("POR_REVISAR");
  });
});
