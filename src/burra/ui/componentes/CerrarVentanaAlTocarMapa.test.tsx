import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const llamadas: unknown[] = [];
vi.mock("react-leaflet", async (original) => ({
  ...(await original<typeof import("react-leaflet")>()),
  useMapEvents: (eventos: unknown) => {
    llamadas.push(eventos);
    return null;
  },
}));

import { CerrarVentanaAlTocarMapa } from "./MapaLeaflet";

describe("CerrarVentanaAlTocarMapa", () => {
  // O1-B2 (auditoría): con un objeto nuevo en cada render, react-leaflet quitaría y volvería
  // a poner el oyente «click» del mapa en cada tic del reloj.
  it("pasa siempre el mismo objeto de eventos a useMapEvents aunque se vuelva a pintar", () => {
    const alTocar = { current: vi.fn() };
    const { rerender } = render(<CerrarVentanaAlTocarMapa alTocar={alTocar} />);
    rerender(<CerrarVentanaAlTocarMapa alTocar={alTocar} />);
    rerender(<CerrarVentanaAlTocarMapa alTocar={alTocar} />);
    expect(llamadas.length).toBe(3);
    expect(llamadas[1]).toBe(llamadas[0]);
    expect(llamadas[2]).toBe(llamadas[0]);
    (llamadas[0] as { click: () => void }).click();
    expect(alTocar.current).toHaveBeenCalledTimes(1);
  });
});
