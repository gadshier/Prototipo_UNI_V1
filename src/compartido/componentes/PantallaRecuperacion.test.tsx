import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PantallaRecuperacion } from "./PantallaRecuperacion";

describe("PantallaRecuperacion", () => {
  it("muestra el mensaje sereno y las dos salidas", () => {
    render(<PantallaRecuperacion alReiniciar={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Algo no salió como se esperaba en la demostración");
    expect(screen.getByRole("button", { name: "Reiniciar demo" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a la portada" })).toHaveAttribute("href", "/");
  });

  it("«Reiniciar demo» ejecuta el reinicio", async () => {
    const alReiniciar = vi.fn();
    render(<PantallaRecuperacion alReiniciar={alReiniciar} />);
    await userEvent.click(screen.getByRole("button", { name: "Reiniciar demo" }));
    expect(alReiniciar).toHaveBeenCalledTimes(1);
  });
});
