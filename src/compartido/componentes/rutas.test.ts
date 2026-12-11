import { describe, expect, it } from "vitest";
import { normalizarRuta, rutaActiva } from "./rutas";

describe("rutas", () => {
  it("normaliza la barra final", () => {
    expect(normalizarRuta("/comedor/admin/")).toBe("/comedor/admin");
    expect(normalizarRuta("/")).toBe("/");
  });

  it("elige la coincidencia más larga", () => {
    const rutas = ["/comedor/admin/", "/comedor/admin/cupos/"];
    expect(rutaActiva("/comedor/admin/cupos/", rutas)).toBe("/comedor/admin/cupos/");
    expect(rutaActiva("/comedor/admin", rutas)).toBe("/comedor/admin/");
  });

  it("no confunde prefijos parciales", () => {
    expect(rutaActiva("/comedor/administrar", ["/comedor/admin/"])).toBeUndefined();
  });
});
