// Añadido A2. Prueba de humo de las pantallas nuevas (sin navegador): se pintan y sus acciones responden.
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { acciones, fijarActor } from "@/comedor/aplicacion";
import { PantallaAdminMenus } from "./PantallaAdminMenus";
import { PantallaAdminNoRecogidos } from "./PantallaAdminNoRecogidos";

vi.mock("next/navigation", () => ({ usePathname: () => "/comedor/admin/menus/" }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
});

beforeEach(() => {
  localStorage.clear();
  acciones.reiniciarDemo();
  fijarActor("Administrador");
  vi.mocked(toast.success).mockClear();
});

describe("Menús por fecha", () => {
  it("muestra la semana y publica un menú de la semana siguiente", async () => {
    const user = userEvent.setup();
    render(<PantallaAdminMenus />);
    expect(await screen.findByRole("heading", { name: "Menús por fecha" })).toBeInTheDocument();
    expect(screen.getAllByText(/^Semana del /).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /semana siguiente/i }));
    const celdas = screen.getAllByRole("button", { name: /^Almuerzo del .*Editar$/ });
    await user.click(celdas[celdas.length - 1]);
    const ventana = within(await screen.findByRole("dialog"));
    const principal = ventana.getByLabelText("Plato principal");
    await user.clear(principal);
    await user.type(principal, "Cau cau con arroz");
    await user.click(ventana.getByRole("button", { name: "Publicar ahora" }));
    expect(toast.success).toHaveBeenCalledWith("Menú publicado", expect.anything());
    expect(await screen.findByText("Cau cau con arroz")).toBeInTheDocument();
  });
});

describe("No recogidos", () => {
  it("lista las 12 de ejemplo y «Registrar falta» cambia el estado de la fila", async () => {
    const user = userEvent.setup();
    render(<PantallaAdminNoRecogidos />);
    expect(await screen.findByRole("heading", { name: "No recogidos" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Registrar falta" })).toHaveLength(12);
    await user.click(screen.getAllByRole("button", { name: "Registrar falta" })[0]);
    expect(screen.getAllByRole("button", { name: "Registrar falta" })).toHaveLength(11);
    expect(screen.getAllByText("Falta registrada").length).toBeGreaterThan(0);
  });
});
