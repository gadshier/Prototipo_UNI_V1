import { describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CLAVE_REINICIO } from "@/compartido/estado/almacen";
import { BarraApp } from "./BarraApp";
import { BotonReiniciarDemo } from "./BotonReiniciarDemo";
import { CargandoDemo } from "./CargandoDemo";
import { ChipEstado } from "./ChipEstado";
import { Indicador } from "./Indicador";
import { RotuloDemo } from "./RotuloDemo";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
vi.mock("next/navigation", () => ({ usePathname: () => "/comedor/estudiante/" }));

describe("componentes compartidos", () => {
  it("RotuloDemo muestra el texto recibido", () => {
    render(<RotuloDemo texto="DEMO — datos simulados, sin reservas reales" />);
    expect(screen.getByRole("note")).toHaveTextContent("DEMO — datos simulados, sin reservas reales");
  });

  it("ChipEstado lleva icono y texto, no solo color", () => {
    const { container } = render(<ChipEstado tono="gris" texto="Sin señal" />);
    expect(screen.getByText("Sin señal")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("Indicador muestra el sello «Simulado» por defecto", () => {
    render(<Indicador etiqueta="Disponibles" valor={60} />);
    expect(screen.getByText("Simulado")).toBeInTheDocument();
    expect(screen.getByText("60")).toBeInTheDocument();
  });

  it("Indicador puede omitir el sello", () => {
    render(<Indicador etiqueta="Turnos" valor={4} simulado={false} />);
    expect(screen.queryByText("Simulado")).toBeNull();
  });

  it("CargandoDemo anuncia «Cargando demo…» como estado", () => {
    render(<CargandoDemo />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando demo…");
  });

  it("CargandoDemo acepta otro texto", () => {
    render(<CargandoDemo texto="Recuperando la ruta…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Recuperando la ruta…");
  });

  it("BotonReiniciarDemo ejecuta la acción en un clic", async () => {
    const alReiniciar = vi.fn();
    render(<BotonReiniciarDemo alReiniciar={alReiniciar} />);
    await userEvent.click(screen.getByRole("button", { name: /reiniciar demo/i }));
    expect(alReiniciar).toHaveBeenCalledTimes(1);
  });

  it("BotonReiniciarDemo con doble clic no apila avisos (mismo id)", async () => {
    vi.mocked(toast.success).mockClear();
    const alReiniciar = vi.fn();
    render(<BotonReiniciarDemo alReiniciar={alReiniciar} />);
    await userEvent.dblClick(screen.getByRole("button", { name: /reiniciar demo/i }));
    expect(alReiniciar).toHaveBeenCalledTimes(2);
    const ids = vi.mocked(toast.success).mock.calls.map(([, opciones]) => (opciones as { id?: string }).id);
    expect(ids).toEqual(["demo-reiniciada", "demo-reiniciada"]);
  });

  it("BotonReiniciarDemo avisa a las otras ventanas (época de reinicio)", async () => {
    localStorage.removeItem(CLAVE_REINICIO);
    render(<BotonReiniciarDemo alReiniciar={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /reiniciar demo/i }));
    const epoca = JSON.parse(localStorage.getItem(CLAVE_REINICIO) ?? "null");
    expect(Array.isArray(epoca?.claves)).toBe(true);
  });

  it("BarraApp enlaza de vuelta al portal con el texto «Portal»", () => {
    render(
      <BarraApp
        marca="Comedor UNI"
        rutaInicio="/comedor/estudiante/"
        roles={[{ id: "estudiante", etiqueta: "Estudiante", ruta: "/comedor/estudiante/" }]}
      />,
    );
    const regreso = screen.getByRole("link", { name: "Portal" });
    expect(regreso).toHaveAttribute("href", "/");
  });
});
