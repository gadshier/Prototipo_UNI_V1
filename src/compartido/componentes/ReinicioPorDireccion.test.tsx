import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { reiniciarAlmacenamientoParaPruebas } from "@/compartido/estado/almacenamientoSeguro";
import { ReinicioPorDireccion } from "./ReinicioPorDireccion";

describe("ReinicioPorDireccion", () => {
  afterEach(() => {
    // reiniciarYRecargar detiene las escrituras: se reactivan para las demás pruebas.
    reiniciarAlmacenamientoParaPruebas();
    localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("con ?reiniciar=1 borra las claves uni-* y recarga sin el parámetro", () => {
    localStorage.setItem("uni-comedor-v2", "{}");
    localStorage.setItem("uni-burra-v2", "{}");
    localStorage.setItem("ajena", "1");
    window.history.replaceState(null, "", "/comedor/operador/?reiniciar=1");
    const navegar = vi.fn();
    render(<ReinicioPorDireccion navegar={navegar} />);
    expect(localStorage.getItem("uni-comedor-v2")).toBeNull();
    expect(localStorage.getItem("uni-burra-v2")).toBeNull();
    expect(localStorage.getItem("ajena")).toBe("1");
    expect(navegar).toHaveBeenCalledWith("/comedor/operador/");
  });

  it("sin el parámetro no toca nada", () => {
    localStorage.setItem("uni-comedor-v2", "{}");
    window.history.replaceState(null, "", "/comedor/operador/");
    const navegar = vi.fn();
    const { container } = render(<ReinicioPorDireccion navegar={navegar} />);
    expect(localStorage.getItem("uni-comedor-v2")).toBe("{}");
    expect(navegar).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it("en una ruta oculta recarga esa misma ruta una sola vez (sin bucles)", () => {
    window.history.replaceState(null, "", "/comedor/admin/cupos/?reiniciar=1");
    const navegar = vi.fn();
    const { rerender } = render(<ReinicioPorDireccion navegar={navegar} />);
    rerender(<ReinicioPorDireccion navegar={navegar} />);
    expect(navegar).toHaveBeenCalledTimes(1);
    expect(navegar).toHaveBeenCalledWith("/comedor/admin/cupos/");
  });
});
