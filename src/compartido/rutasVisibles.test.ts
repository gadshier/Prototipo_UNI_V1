import { describe, expect, it } from "vitest";
import { PANTALLAS_VISIBLES, esRutaVisible, rutaPrincipal, soloVisibles } from "./rutasVisibles";

describe("rutasVisibles", () => {
  it("se ven las P0 de cada app, las P1 del Comedor (A1-C2, sin Espera desde O1-C) y los indicadores de La Burra (A1-B2)", () => {
    const visibles = Object.entries(PANTALLAS_VISIBLES)
      .filter(([, v]) => v)
      .map(([r]) => r);
    expect(visibles).toEqual([
      "/integracion/intralu/",
      "/integracion/mesa-de-partes/",
      "/comedor/estudiante/",
      "/comedor/operador/",
      "/comedor/admin/",
      "/comedor/admin/cupos/",
      "/comedor/admin/analitica/",
      "/comedor/admin/menus/",
      "/comedor/admin/no-recogidos/",
      "/burra/estudiante/",
      "/burra/conductor/",
      "/burra/admin/",
      "/burra/admin/indicadores/",
      "/burra/admin/flota/",
    ]);
  });

  it("O1-C: «Espera y raciones liberadas» queda oculta y su dirección lleva al Centro de control", () => {
    expect(PANTALLAS_VISIBLES["/comedor/admin/espera/"]).toBe(false);
    expect(esRutaVisible("/comedor/admin/espera/")).toBe(false);
    expect(rutaPrincipal("/comedor/admin/espera/")).toBe("/comedor/admin/");
  });

  // Las pruebas de pantallas ocultas usan una lista propia (no dependen de qué esté oculto hoy).
  const conOculta = { ...PANTALLAS_VISIBLES, "/burra/admin/indicadores/": false };

  it("una pantalla en construcción marcada false queda oculta", () => {
    expect(esRutaVisible("/burra/admin/indicadores/", conOculta)).toBe(false);
    expect(esRutaVisible("/burra/admin/indicadores/")).toBe(true);
  });

  it("compara sin importar la barra final y deja pasar lo que no está en la lista", () => {
    expect(esRutaVisible("/burra/admin/indicadores", conOculta)).toBe(false);
    expect(esRutaVisible("/comedor/admin/cupos")).toBe(true);
    expect(esRutaVisible("/")).toBe(true);
    expect(esRutaVisible("/otra/")).toBe(true);
  });

  it("una ruta oculta lleva a la pantalla principal de su rol", () => {
    expect(rutaPrincipal("/comedor/admin/cupos/")).toBe("/comedor/admin/");
    expect(rutaPrincipal("/burra/admin/indicadores", conOculta)).toBe("/burra/admin/");
  });

  it("si el padre también está oculto o no existe, sube hasta la portada", () => {
    const lista = { "/a/b/": false, "/a/b/c/": false };
    expect(rutaPrincipal("/a/b/c/", lista)).toBe("/");
  });

  it("activar una pantalla es cambiar su valor en la lista", () => {
    const activa = { ...PANTALLAS_VISIBLES, "/comedor/admin/espera/": true };
    const enlaces = [{ ruta: "/comedor/admin/" }, { ruta: "/comedor/admin/cupos/" }, { ruta: "/comedor/admin/espera/" }];
    expect(soloVisibles(enlaces, activa).map((e) => e.ruta)).toEqual(["/comedor/admin/", "/comedor/admin/cupos/", "/comedor/admin/espera/"]);
    expect(soloVisibles(enlaces).map((e) => e.ruta)).toEqual(["/comedor/admin/", "/comedor/admin/cupos/"]);
  });
});
