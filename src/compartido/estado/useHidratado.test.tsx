import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { useHidratado } from "./useHidratado";

function Muestra() {
  const hidratado = useHidratado();
  return <span>{hidratado ? "cliente" : "servidor"}</span>;
}

describe("useHidratado", () => {
  it("devuelve false al generar el HTML estático", () => {
    expect(renderToString(<Muestra />)).toContain("servidor");
  });

  it("devuelve true en el navegador", () => {
    render(<Muestra />);
    expect(screen.getByText("cliente")).toBeInTheDocument();
  });
});
