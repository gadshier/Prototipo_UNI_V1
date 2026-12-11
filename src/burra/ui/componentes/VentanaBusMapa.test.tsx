import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { RUTAS, type BusEnMapa } from "@/burra/aplicacion";
import { VentanaBusMapa, colocarVentanaBus, type EtaParadero } from "./VentanaBusMapa";

const sjl = RUTAS.find((r) => r.id === "sjl")!;

function bus(parcial: Partial<BusEnMapa> = {}): BusEnMapa {
  return {
    id: "u03",
    numeroUnidad: "03",
    tipo: "BUS",
    rutaId: "sjl",
    sentido: "HACIA_UNI",
    estado: "EN_RUTA",
    avance: 0,
    transmite: true,
    ultimaSenal: 0,
    retrasoRestante: 0,
    viajeIniciado: true,
    conductor: "Ficticio",
    ocupacion: "CON_ESPACIO",
    posicion: [-12, -77],
    estadoMostrado: "EN_RUTA",
    segundosDesdeSenal: 5,
    nombreRuta: "San Juan de Lurigancho",
    ...parcial,
  } as BusEnMapa;
}

const etas: EtaParadero[] = [
  { paradero: sjl.paraderos[0], segundos: null },
  { paradero: sjl.paraderos[4], segundos: 230 },
  { paradero: sjl.paraderos[5], segundos: 400 },
];

function montar(b: BusEnMapa, e: EtaParadero[] = etas, cancelada = false) {
  const contenedorRef = createRef<HTMLDivElement>() as { current: HTMLDivElement | null };
  contenedorRef.current = document.createElement("div");
  const enfocarAlAbrirRef = { current: false };
  const alCerrar = vi.fn();
  const vista = render(
    <VentanaBusMapa
      bus={b}
      etas={e}
      rutaCancelada={cancelada}
      contenedorRef={contenedorRef}
      enfocarAlAbrirRef={enfocarAlAbrirRef}
      alCerrar={alCerrar}
    />,
  );
  return { ...vista, alCerrar, contenedorRef, enfocarAlAbrirRef };
}

describe("VentanaBusMapa", () => {
  // En jsdom no hay marcador que seguir: la ventana queda oculta (visibility), de ahí `hidden: true`.
  it("muestra unidad, ruta y sentido, estado, próximo paradero y tiempo estimado", () => {
    montar(bus());
    const ventana = screen.getByRole("dialog", { hidden: true });
    expect(document.getElementById(ventana.getAttribute("aria-labelledby")!)).toHaveTextContent("Unidad 03");
    expect(ventana).toHaveTextContent("San Juan de Lurigancho · Hacia la UNI");
    expect(ventana).toHaveTextContent("En ruta");
    expect(ventana).toHaveTextContent(`Próximo paradero${sjl.paraderos[4].nombre}`);
    expect(ventana).toHaveTextContent("Tiempo estimadoLlega en 4 min");
    expect(ventana).not.toHaveTextContent("Última señal");
  });

  it("en Transporte muestra además la última señal simulada", () => {
    const contenedorRef = { current: document.createElement("div") };
    render(
      <VentanaBusMapa
        bus={bus()}
        etas={etas}
        rutaCancelada={false}
        conUltimaSenal
        contenedorRef={contenedorRef}
        enfocarAlAbrirRef={{ current: false }}
        alCerrar={() => {}}
      />,
    );
    expect(screen.getByRole("dialog", { hidden: true })).toHaveTextContent("Última señal: hace 5 s (simulado)");
  });

  it("se actualiza en vivo: averiada o con la ruta cancelada no inventa un tiempo", () => {
    const { rerender, contenedorRef, enfocarAlAbrirRef, alCerrar } = montar(bus());
    const sinEtas = etas.map((e) => ({ ...e, segundos: null }));
    rerender(
      <VentanaBusMapa
        bus={bus({ estado: "AVERIADO", estadoMostrado: "AVERIADO" })}
        etas={sinEtas}
        rutaCancelada={false}
        contenedorRef={contenedorRef}
        enfocarAlAbrirRef={enfocarAlAbrirRef}
        alCerrar={alCerrar}
      />,
    );
    expect(screen.getByRole("dialog", { hidden: true })).toHaveTextContent("Averiada: sin tiempo estimado");
    rerender(
      <VentanaBusMapa
        bus={bus()}
        etas={sinEtas}
        rutaCancelada
        contenedorRef={contenedorRef}
        enfocarAlAbrirRef={enfocarAlAbrirRef}
        alCerrar={alCerrar}
      />,
    );
    expect(screen.getByRole("dialog", { hidden: true })).toHaveTextContent("Ruta cancelada: sin tiempo estimado");
  });

  it("se cierra con su botón y con Escape, y no deja el oyente de teclado al desmontarse", () => {
    const quitar = vi.spyOn(document, "removeEventListener");
    const { alCerrar, unmount } = montar(bus());
    fireEvent.click(document.querySelector("button[aria-label='Cerrar ventana de Unidad 03']")!);
    expect(alCerrar).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(alCerrar).toHaveBeenCalledTimes(2);
    unmount();
    expect(quitar).toHaveBeenCalledWith("keydown", expect.any(Function));
    quitar.mockRestore();
  });
});

describe("colocarVentanaBus", () => {
  const mapa = { ancho: 342, alto: 340 };
  const ventana = { ancho: 272, alto: 150 };
  const zoom = { x: 10, y: 10, ancho: 34, alto: 66, peso: 60 };
  const verRuta = { x: 150, y: 12, ancho: 180, alto: 44, peso: 30 };

  it("queda dentro del mapa aunque la unidad esté en un borde", () => {
    for (const etiqueta of [
      { x: 0, y: 0, ancho: 50, alto: 30 },
      { x: 300, y: 310, ancho: 50, alto: 30 },
      { x: 150, y: 160, ancho: 50, alto: 30 },
    ]) {
      const p = colocarVentanaBus(etiqueta, ventana, mapa, [zoom, verRuta]);
      expect(p.x).toBeGreaterThanOrEqual(6);
      expect(p.y).toBeGreaterThanOrEqual(6);
      expect(p.x + ventana.ancho).toBeLessThanOrEqual(mapa.ancho - 6);
      expect(p.y + ventana.alto).toBeLessThanOrEqual(mapa.alto - 6);
    }
  });

  it("no tapa la unidad elegida en un mapa de celular (340 px de alto)", () => {
    const alta = { ancho: 272, alto: 150 };
    for (const y of [60, 120, 160, 220]) {
      const etiqueta = { x: 140, y, ancho: 58, alto: 30 };
      const p = colocarVentanaBus(etiqueta, alta, mapa, [zoom, verRuta]);
      const tapa = p.x < etiqueta.x + etiqueta.ancho && p.x + alta.ancho > etiqueta.x && p.y < etiqueta.y + etiqueta.alto && p.y + alta.alto > etiqueta.y;
      expect(tapa).toBe(false);
    }
  });

  it("queda junto a la unidad aunque roce el crédito del mapa", () => {
    const credito = { x: 0, y: 318, ancho: 342, alto: 22, peso: 0.05 };
    const etiqueta = { x: 110, y: 300, ancho: 56, alto: 30 };
    const p = colocarVentanaBus(etiqueta, { ancho: 272, alto: 133 }, mapa, [zoom, verRuta, credito]);
    expect(p.y + 133).toBeLessThanOrEqual(etiqueta.y);
    expect(etiqueta.y - (p.y + 133)).toBeLessThanOrEqual(10);
  });

  it("no tapa «Acercar»/«Alejar» ni «Ver ruta completa» cuando hay sitio", () => {
    const etiqueta = { x: 40, y: 40, ancho: 50, alto: 30 };
    const p = colocarVentanaBus(etiqueta, ventana, mapa, [zoom, verRuta]);
    const caja = { ...p, ...ventana };
    const solapa = (r: typeof zoom) =>
      caja.x < r.x + r.ancho && caja.x + caja.ancho > r.x && caja.y < r.y + r.alto && caja.y + caja.alto > r.y;
    expect(solapa(zoom)).toBe(false);
    expect(solapa(verRuta)).toBe(false);
  });
});
