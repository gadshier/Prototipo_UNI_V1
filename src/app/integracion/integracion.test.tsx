import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import PaginaIntralu from "./intralu/page";
import PaginaMesaDePartes from "./mesa-de-partes/page";
import { formatearFechaRelativa } from "./datos";

describe("formatearFechaRelativa", () => {
  it("calcula fechas reales recientes respetando cambios de mes y año", () => {
    expect(formatearFechaRelativa(new Date(2026, 10, 22), 1)).toBe("21 nov 2026");
    expect(formatearFechaRelativa(new Date(2026, 10, 22), 6)).toBe("16 nov 2026");
    expect(formatearFechaRelativa(new Date(2026, 0, 2), 3)).toBe("30 dic 2025");
  });
});

describe("Vistas de muestra de servicios universitarios", () => {
  it("INTRALU muestra datos del alumno, accesos y el enlace oficial", () => {
    render(<PaginaIntralu />);

    expect(screen.getByRole("heading", { name: "Portal del alumno (INTRALU)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vista de muestra" })).toBeInTheDocument();

    expect(screen.getByText("Datos simulados · no es la pantalla real del sistema")).toBeInTheDocument();
    expect(screen.getByText(/Andrea Torres/)).toBeInTheDocument();
    expect(screen.getByText(/20260001B/)).toBeInTheDocument();
    expect(screen.getByText("Condición: alumno activo")).toBeInTheDocument();
    expect(screen.getByText("Control de matrícula")).toBeInTheDocument();
    expect(screen.getByText("Récord de notas")).toBeInTheDocument();
    expect(screen.getAllByText("Se abre en INTRALU, que también admite la cuenta institucional")).toHaveLength(2);
    expect(screen.queryByRole("region", { name: "Detalles de integración" })).not.toBeInTheDocument();

    const regreso = screen.getByRole("link", { name: /volver al portal/i });
    expect(regreso).toHaveAttribute("href", "/");

    expect(screen.queryByRole("link", { name: /abrir el sitio actual/i })).toBeNull();
    const oficial = screen.getByRole("link", { name: /ir al sitio oficial/i });
    expect(oficial).toHaveAttribute("href", "https://alumnos.uni.edu.pe/login");
    expect(oficial).toHaveAttribute("target", "_blank");
    expect(oficial).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("Mesa de Partes Virtual muestra tres trámites recientes, sus estados y los enlaces oficiales", () => {
    render(<PaginaMesaDePartes />);

    expect(screen.getByRole("heading", { name: "Mesa de Partes Virtual" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vista de muestra" })).toBeInTheDocument();

    expect(screen.getByText("Datos simulados · no es la pantalla real del sistema")).toBeInTheDocument();
    expect(screen.getByText("Exp. 0041825")).toBeInTheDocument();
    expect(screen.getByText("Exp. 0041690")).toBeInTheDocument();
    expect(screen.getByText("Exp. 0041312")).toBeInTheDocument();

    const ahora = new Date();
    expect(screen.getByText(formatearFechaRelativa(ahora, 1))).toBeInTheDocument();
    expect(screen.getByText(formatearFechaRelativa(ahora, 3))).toBeInTheDocument();
    expect(screen.getByText(formatearFechaRelativa(ahora, 6))).toBeInTheDocument();

    expect(screen.getByText("Recibido")).toBeInTheDocument();
    expect(screen.getByText("En evaluación")).toBeInTheDocument();
    expect(screen.getByText("Atendido")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Detalles de integración" })).not.toBeInTheDocument();

    const regreso = screen.getByRole("link", { name: /volver al portal/i });
    expect(regreso).toHaveAttribute("href", "/");

    expect(screen.queryByRole("link", { name: /abrir el sitio actual/i })).toBeNull();
    const oficial = screen.getByRole("link", { name: /ir al sitio oficial/i });
    expect(oficial).toHaveAttribute("href", "https://sgduni.uni.edu.pe/portal-Web/");
    expect(oficial).toHaveAttribute("target", "_blank");
    expect(oficial).toHaveAttribute("rel", "noopener noreferrer");

    const nuevoTramite = screen.getByRole("link", { name: /nuevo trámite/i });
    expect(nuevoTramite).toHaveAttribute("href", "https://sgduni.uni.edu.pe/portal-Web/");
    expect(nuevoTramite).toHaveAttribute("target", "_blank");
    expect(nuevoTramite).toHaveAttribute("rel", "noopener noreferrer");
  });
});
