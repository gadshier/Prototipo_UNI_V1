import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Portada from "./page";

describe("Portada del portal único", () => {
  it("muestra el encabezado del portal, la sesión de demostración y las cuatro tarjetas con sus destinos y distintivos", () => {
    render(<Portada />);

    expect(screen.getByText("Portal del estudiante · prototipo")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Los servicios del estudiante, en un solo portal" })).toBeInTheDocument();
    expect(screen.getByText("Sesión de demostración · cuenta institucional")).toBeInTheDocument();
    expect(screen.getByText(/Andrea Torres/)).toBeInTheDocument();
    expect(screen.getByText(/20260001B/)).toBeInTheDocument();

    const enlaces = screen.getAllByRole("link");
    expect(enlaces).toHaveLength(3);
    // En Vitest (sin la configuración de `trailingSlash` de Next) `next/link` quita la barra final.
    expect(enlaces.map((e) => e.getAttribute("href")?.replace(/\/$/, ""))).toEqual([
      "/integracion/intralu",
      "/integracion/mesa-de-partes",
      "/comedor/estudiante",
    ]);

    expect(screen.getByRole("heading", { name: "Portal del alumno (INTRALU)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mesa de Partes Virtual" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Comedor UNI" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "La Burra UNI" })).toBeInTheDocument();

    expect(screen.getAllByText("Vista de muestra")).toHaveLength(2);
    expect(screen.getAllByText("Demostración navegable")).toHaveLength(1);
    expect(screen.getAllByText("Ver muestra")).toHaveLength(2);
    expect(screen.getAllByText("Abrir demo")).toHaveLength(1);

    expect(screen.queryByRole("heading", { name: "Cómo se unen" })).not.toBeInTheDocument();
  });

  it("solo el Comedor queda habilitado; La Burra se muestra como «Próximamente», sin enlace", () => {
    render(<Portada />);

    expect(
      screen
        .getByRole("link", { name: /Comedor UNI/ })
        .getAttribute("href")
        ?.replace(/\/$/, ""),
    ).toBe("/comedor/estudiante");

    const tarjetaBurra = screen.getByRole("heading", { name: "La Burra UNI" }).closest("li");
    expect(tarjetaBurra).not.toBeNull();
    expect(tarjetaBurra).toHaveTextContent("Próximamente");
    expect(tarjetaBurra?.querySelector("a")).toBeNull();
    expect(tarjetaBurra).not.toHaveTextContent("Abrir demo");
    expect(tarjetaBurra?.querySelector("[aria-disabled='true']")).not.toBeNull();

    const hrefs = screen.getAllByRole("link").map((e) => e.getAttribute("href") ?? "");
    expect(hrefs.some((h) => h.startsWith("/burra/"))).toBe(false);
  });

  it("el subtítulo ya no presenta el transporte como demostración disponible", () => {
    render(<Portada />);
    expect(
      screen.getByText("Demostración del comedor, con acceso al portal del alumno y a la Mesa de Partes Virtual."),
    ).toBeInTheDocument();
  });
});
