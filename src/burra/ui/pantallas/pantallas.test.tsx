import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BUS_DEMO_ID, RUTAS, acciones, almacen, selectores } from "@/burra/aplicacion";
import type { PropsMapaBurra } from "../componentes/MapaBurra";
import { limpiarEstadoNotificadorParaPruebas, reiniciarAvisosVistos } from "../componentes/presentacion";

const { mockPathname, mockToast } = vi.hoisted(() => {
  const fn = Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  });
  return {
    mockPathname: vi.fn(() => "/burra/estudiante/"),
    mockToast: fn,
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

vi.mock("sonner", () => ({
  toast: mockToast,
}));

// Doble de prueba para el mapa (Leaflet no funciona en jsdom).
vi.mock("../componentes/MapaBurra", () => ({
  MapaBurra: ({
    rutas,
    rutaActivaId,
    buses,
    paraderoSeleccionadoId,
    busSeleccionadoId,
    alSeleccionarBus,
    claveEncuadreCompleto,
    modo,
  }: PropsMapaBurra) => {
    const rutaActiva = rutas.find((r) => r.id === rutaActivaId);
    return (
      <div
        data-testid="mapa-burra-doble"
        data-modo={modo}
        data-ruta-activa={rutaActivaId ?? "TODAS"}
        data-paradero={paraderoSeleccionadoId ?? ""}
        data-bus-seleccionado={busSeleccionadoId ?? ""}
        data-encuadre-completo={String(claveEncuadreCompleto ?? 0)}
      >
        <span>{rutaActiva ? rutaActiva.nombre : "Todas las rutas"}</span>
        {buses.map((bus) => (
          <button
            key={bus.id}
            type="button"
            data-testid={`marcador-bus-${bus.id}`}
            onClick={() => alSeleccionarBus?.(bus.id)}
          >
            Unidad {bus.numeroUnidad} ({bus.estadoMostrado})
          </button>
        ))}
      </div>
    );
  },
}));

import { AccionesBarra } from "../AccionesBarra";
import { PantallaAdmin } from "./PantallaAdmin";
import { PantallaConductor } from "./PantallaConductor";
import { PantallaEstudiante } from "./PantallaEstudiante";

async function prepararAlmacen() {
  localStorage.clear();
  limpiarEstadoNotificadorParaPruebas();
  mockToast.mockClear();
  mockToast.success.mockClear();
  mockToast.error.mockClear();
  mockToast.warning.mockClear();
  mockToast.info.mockClear();
  acciones.reiniciarDemo();
  await act(async () => {
    await almacen.persist.rehydrate();
  });
}

describe("Pantallas P0 de La Burra UNI", () => {
  beforeEach(async () => {
    await prepararAlmacen();
  });

  it("flujo completo: Conductor reporta falla -> Estudiante ve aviso urgente y siguiente bus -> Transporte asigna reemplazo y resuelve", async () => {
    const user = userEvent.setup();

    // 1. Conductor reporta falla en Unidad 03
    const vistaConductor = render(<PantallaConductor />);
    expect(screen.getByText("Unidad 03")).toBeInTheDocument();
    expect(screen.getByText("Viaje en curso")).toBeInTheDocument();
    expect(screen.getByText("San Juan de Lurigancho")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Reportar falla/i }));
    const dialogoConfirmar = screen.getByRole("dialog");
    await user.click(
      within(dialogoConfirmar).getByRole("button", {
        name: /Confirmar reporte de falla/i,
      }),
    );

    expect(
      screen.getByText("Falla reportada — Transporte fue avisado (simulación)"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Reportar falla/i }),
    ).toBeDisabled();
    vistaConductor.unmount();

    // Volver a abrir Conductor con la unidad ya averiada no produce error
    const vistaConductorAveriada = render(<PantallaConductor />);
    expect(
      screen.getByText("Falla reportada — Transporte fue avisado (simulación)"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Reportar falla/i }),
    ).toBeDisabled();
    vistaConductorAveriada.unmount();

    // 2. Estudiante ve el aviso urgente y el siguiente bus (Unidad 04)
    const vistaEstudiante = render(<PantallaEstudiante />);
    expect(
      screen.getByText(/Unidad 04 · San Juan de Lurigancho/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Avisos/i }));
    expect(screen.getByText("Falla en Unidad 03")).toBeInTheDocument();
    expect(screen.getByText("Urgente")).toBeInTheDocument();
    expect(screen.getByText("Incidencia: Abierta")).toBeInTheDocument();
    vistaEstudiante.unmount();

    // 3. Transporte gestiona la incidencia: En revisión, asigna reemplazo y pasa a Resuelta
    const vistaAdmin = render(<PantallaAdmin />);
    expect(
      screen.getByText(/Falla mecánica reportada en Unidad 03/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Gestionar incidencia/i }),
    );
    const dialogoGestion = screen.getByRole("dialog");

    await user.click(
      within(dialogoGestion).getByRole("button", { name: /En revisión/i }),
    );
    expect(
      within(dialogoGestion).getByRole("button", { name: /En revisión/i }),
    ).toBeDisabled();

    await user.click(
      within(dialogoGestion).getByRole("button", { name: /Asignar reemplazo/i }),
    );
    expect(
      within(dialogoGestion).getByText(/Bus de reemplazo asignado: Unidad 08/i),
    ).toBeInTheDocument();

    await user.click(
      within(dialogoGestion).getByRole("button", {
        name: /Marcar como Resuelta/i,
      }),
    );

    // Incidencia resuelta pasa a cerradas y la Unidad 03 vuelve a En ruta
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("No hay incidencias abiertas")).toBeInTheDocument();

    const u03 = selectores
      .flota(almacen.getState())
      .find((b) => b.id === "u03");
    expect(u03?.estadoMostrado).toBe("EN_RUTA");

    vistaAdmin.unmount();
  });

  it("cambiar de ruta en Estudiante actualiza mapa, buses, paraderos y próximo bus", async () => {
    const user = userEvent.setup();
    render(<PantallaEstudiante />);

    const mapa = screen.getByTestId("mapa-burra-doble");
    expect(mapa).toHaveAttribute("data-ruta-activa", "sjl");
    expect(screen.getByTestId("marcador-bus-u03")).toBeInTheDocument();
    expect(
      screen.getByText(/Unidad 03 · San Juan de Lurigancho/i),
    ).toBeInTheDocument();

    // Cambiar a ruta Carabayllo (paradero 1 ya fue superado por las unidades en ruta -> Ya pasó)
    await user.click(screen.getByRole("button", { name: "Carabayllo" }));

    expect(screen.getByTestId("mapa-burra-doble")).toHaveAttribute(
      "data-ruta-activa",
      "carabayllo",
    );
    expect(screen.queryByTestId("marcador-bus-u03")).not.toBeInTheDocument();
    expect(screen.getByTestId("marcador-bus-u01")).toBeInTheDocument();
    expect(screen.getByText("Ya pasó por tu paradero")).toBeInTheDocument();

    // Tocar una unidad abre su ventana sobre el mapa (VentanaBusMapa, dentro del mapa):
    // el detalle ya no se repite debajo del mapa.
    await user.click(screen.getByTestId("marcador-bus-u01"));
    expect(screen.queryByText(/Última señal: hace/i)).not.toBeInTheDocument();

    // Pestaña Horarios: varias salidas por sentido, rotuladas como referenciales
    await user.click(screen.getByRole("tab", { name: /Horarios/i }));
    expect(
      screen.getByText("Horarios referenciales, por validar con Transporte"),
    ).toBeInTheDocument();
    expect(screen.getByText("05:35")).toBeInTheDocument();
    expect(screen.getByText("06:05")).toBeInTheDocument();
    expect(screen.getByText("Confirmada")).toBeInTheDocument();
    expect(screen.getAllByText("Referencial").length).toBeGreaterThanOrEqual(5);
    expect(screen.getByText("Retorno")).toBeInTheDocument();
    expect(screen.getAllByText("Puerta 5 UNI").length).toBeGreaterThanOrEqual(1);

    // Elegir «Puerta 5 UNI» vuelve al Mapa y muestra el próximo bus de Carabayllo
    await user.click(screen.getByRole("button", { name: /Puerta 5 UNI/i }));
    expect(
      screen.getByText(/Unidad 02 · Carabayllo · Hacia la UNI/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("eta-principal").textContent).toMatch(
      /Llega en \d+ min|Llegando/,
    );
  });

  it("muestra «Aviso recibido (simulación)» al llegar un aviso nuevo en cualquier pestaña y valida el formulario de Transporte", async () => {
    const user = userEvent.setup();
    const vistaEstudiante = render(<PantallaEstudiante />);

    // Cambiar a Horarios y disparar un aviso nuevo
    await user.click(screen.getByRole("tab", { name: /Horarios/i }));
    act(() => {
      acciones.publicarAviso(
        "Refuerzo matutino",
        "Sale una unidad adicional en 10 minutos.",
        "sjl",
        "INFORMATIVA",
      );
    });

    // Queda como notificación bajo la campana (no un aviso que desaparece solo).
    const nueva = screen.getByRole("region", { name: "Avisos nuevos" });
    expect(within(nueva).getByText(/Aviso recibido \(simulación\)/)).toBeInTheDocument();
    expect(within(nueva).getByText("Refuerzo matutino")).toBeInTheDocument();
    expect(mockToast).not.toHaveBeenCalled();
    // Sigue ahí al volver al mapa; se va al cerrarla.
    await user.click(screen.getByRole("tab", { name: /Mapa/i }));
    expect(within(nueva).getByText("Refuerzo matutino")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar aviso: Refuerzo matutino" }));
    expect(within(nueva).queryByText("Refuerzo matutino")).not.toBeInTheDocument();
    vistaEstudiante.unmount();

    // En Transporte, publicar aviso vacío muestra el mensaje de rechazo comprensible
    render(<PantallaAdmin />);
    await user.click(screen.getByRole("button", { name: /Publicar aviso/i }));
    expect(
      screen.getByText(
        "Completa el título y el mensaje antes de publicar el aviso.",
      ),
    ).toBeInTheDocument();
  });

  it("AccionesBarra fija el actor según la ruta y permite reiniciar la demo", async () => {
    const user = userEvent.setup();
    mockPathname.mockReturnValue("/burra/admin/");
    render(<AccionesBarra />);

    act(() => {
      acciones.simularDesvio("sjl");
    });

    const ultimoEvento = selectores.historial(almacen.getState(), 1)[0];
    expect(ultimoEvento?.actor).toBe("Transporte");

    const botonesReiniciar = screen.getAllByRole("button", {
      name: /Reiniciar demo/i,
    });
    await user.click(botonesReiniciar[0]);

    expect(selectores.incidencias(almacen.getState(), "ABIERTAS")).toHaveLength(
      0,
    );
  });
  it("doble clic: Conductor reporta una sola vez y no muestra error tras el éxito", async () => {
    const user = userEvent.setup();
    render(<PantallaConductor />);
    await user.click(screen.getByRole("button", { name: /Reportar falla/i }));
    const confirmar = within(screen.getByRole("dialog")).getByRole("button", {
      name: /Confirmar reporte de falla/i,
    });
    // Dos clics en el mismo instante, antes de que React vuelva a pintar.
    act(() => {
      fireEvent.click(confirmar);
      fireEvent.click(confirmar);
    });
    expect(selectores.incidencias(almacen.getState(), "ABIERTAS")).toHaveLength(1);
    expect(mockToast.error).not.toHaveBeenCalled();
    expect(screen.queryByText("No se pudo registrar el reporte")).not.toBeInTheDocument();
  });

  it("doble clic: los botones de simulación y «Publicar aviso» actúan una sola vez", async () => {
    render(<PantallaAdmin />);
    const desvio = screen.getByRole("button", { name: /Simular desvío/i });
    act(() => {
      fireEvent.click(desvio);
      fireEvent.click(desvio);
    });
    expect(selectores.incidencias(almacen.getState(), "ABIERTAS")).toHaveLength(1);

    const avisosAntes = almacen.getState().avisos.length;
    fireEvent.change(screen.getByLabelText("Título del aviso"), {
      target: { value: "Salida adicional" },
    });
    fireEvent.change(screen.getByLabelText("Mensaje"), {
      target: { value: "Habrá una salida extra a las 07:00 (prueba)." },
    });
    const publicar = screen.getByRole("button", { name: /Publicar aviso/i });
    act(() => {
      fireEvent.click(publicar);
      fireEvent.click(publicar);
    });
    expect(almacen.getState().avisos.length).toBe(avisosAntes + 1);
    expect(mockToast.error).not.toHaveBeenCalled();
  });
  it("reinicio llegado desde otra ventana: el aviso nuevo posterior sí se anuncia al estudiante", async () => {
    render(<AccionesBarra />);
    const estudiante = render(<PantallaEstudiante />);
    act(() => {
      acciones.reportarFalla(BUS_DEMO_ID);
    });
    expect(screen.getAllByText(/Aviso recibido \(simulación\)/).length).toBeGreaterThan(0);
    // Abrir la lista de avisos con la campana atiende la notificación.
    fireEvent.click(screen.getByRole("button", { name: /^Avisos de la ruta: 2/ }));
    expect(screen.queryByText(/Aviso recibido \(simulación\)/)).not.toBeInTheDocument();
    estudiante.unmount(); // el usuario está ahora en Conductor o Transporte

    // Otra ventana pulsa «Reiniciar demo»: el almacén vuelve a la semilla sin pasar por este botón.
    act(() => {
      almacen.setState(almacen.getInitialState(), true);
    });
    // Nueva falla: reutiliza los mismos identificadores de aviso que antes del reinicio.
    act(() => {
      acciones.reportarFalla(BUS_DEMO_ID);
    });
    render(<PantallaEstudiante />);
    expect(screen.getAllByText(/Aviso recibido \(simulación\)/).length).toBeGreaterThan(0);
  });
  it("«Asignar reemplazo» una sola vez: luego no se ofrece de nuevo ni repite el aviso", async () => {
    const user = userEvent.setup();
    act(() => {
      acciones.reportarFalla(BUS_DEMO_ID);
    });
    render(<PantallaAdmin />);
    await user.click(screen.getByRole("button", { name: /Gestionar incidencia/i }));
    const dialogo = screen.getByRole("dialog");
    await user.click(within(dialogo).getByRole("button", { name: /Asignar reemplazo/i }));
    const avisos = almacen.getState().avisos.length;
    expect(within(dialogo).queryByRole("button", { name: /Asignar reemplazo/i })).toBeNull();
    expect(within(dialogo).getByText(/ya tiene reemplazo asignado/i)).toBeInTheDocument();
    expect(almacen.getState().avisos.length).toBe(avisos);
  });
  it("Transporte: filas de la tabla accesibles con teclado y selección que se limpia al reiniciar", async () => {
    const user = userEvent.setup();
    act(() => {
      acciones.simularDesvio("ves"); // sube siguienteId para que el reinicio se note
    });
    render(<PantallaAdmin />);
    const tabla = screen.getByRole("table");
    const boton = within(tabla).getByRole("button", { name: /Unidad 05/ });
    boton.focus();
    await user.keyboard("{Enter}");
    expect(boton).toHaveAttribute("aria-pressed", "true");
    act(() => {
      acciones.reiniciarDemo();
    });
    expect(within(screen.getByRole("table")).getByRole("button", { name: /Unidad 05/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
  // O1-B2 (auditoría): la ventana de la unidad se cierra al elegir otra cosa por cualquier vía.
  it("Estudiante: elegir otro paradero (selector «Tu paradero») o reiniciar antes del primer tic cierra la ventana de la unidad", async () => {
    const user = userEvent.setup();
    render(<PantallaEstudiante />);
    const mapa = () => screen.getByTestId("mapa-burra-doble");
    await user.click(screen.getByTestId("marcador-bus-u03"));
    expect(mapa()).toHaveAttribute("data-bus-seleccionado", "u03");
    const sjl = RUTAS.find((r) => r.id === "sjl")!;
    const otro = sjl.paraderos.find((p) => p.id !== almacen.getState().preferencias.paraderoId)!;
    act(() => {
      acciones.seleccionarParadero(otro.id); // lo mismo que hace el selector «Tu paradero»
    });
    expect(mapa()).toHaveAttribute("data-bus-seleccionado", "");
    // Reinicio sin que el reloj ni los ids hayan cambiado (antes del primer tic).
    await user.click(screen.getByTestId("marcador-bus-u03"));
    act(() => {
      acciones.reiniciarDemo();
      const e = almacen.getState();
      reiniciarAvisosVistos(e.avisos, e.siguienteId); // lo que hace «Reiniciar demo»
    });
    expect(mapa()).toHaveAttribute("data-bus-seleccionado", "");
  });

  // El cambio de «Filtrar por ruta» (desplegable Radix, no operable en jsdom) se prueba en la batería O.
  it("Transporte: reiniciar antes del primer tic cierra la ventana de la unidad", async () => {
    const user = userEvent.setup();
    render(<PantallaAdmin />);
    const mapa = () => screen.getByTestId("mapa-burra-doble");
    await user.click(screen.getByTestId("marcador-bus-u03"));
    expect(mapa()).toHaveAttribute("data-bus-seleccionado", "u03");
    act(() => {
      acciones.reiniciarDemo();
      const e = almacen.getState();
      reiniciarAvisosVistos(e.avisos, e.siguienteId);
    });
    expect(mapa()).toHaveAttribute("data-bus-seleccionado", "");
  });

  it("Avisos pendientes por ruta: no se arrastran a otra ruta y uno de otra ruta se anuncia al cambiar a ella", async () => {
    const user = userEvent.setup();
    render(<PantallaEstudiante />);
    act(() => {
      acciones.publicarAviso("Refuerzo SJL", "Unidad adicional.", "sjl", "INFORMATIVA");
    });
    const region = () => screen.getByRole("region", { name: "Avisos nuevos" });
    expect(within(region()).getByText("Refuerzo SJL")).toBeInTheDocument();
    // Aviso nuevo para Carabayllo estando en SJL: aún no se muestra.
    act(() => {
      acciones.publicarAviso("Desvío Carabayllo", "Por obras.", "carabayllo", "ADVERTENCIA");
    });
    expect(within(region()).queryByText("Desvío Carabayllo")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Carabayllo/ }));
    // En Carabayllo: no sigue el de SJL, sí aparece el de Carabayllo.
    expect(within(region()).queryByText("Refuerzo SJL")).not.toBeInTheDocument();
    expect(within(region()).getByText("Desvío Carabayllo")).toBeInTheDocument();
    // Abrir la lista atiende solo lo de la ruta visible; el de SJL sigue pendiente al volver.
    await user.click(screen.getByRole("button", { name: /^Avisos de la ruta/ }));
    expect(screen.getAllByText("Desvío Carabayllo").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("tab", { name: /Mapa/i }));
    expect(within(region()).queryByText("Desvío Carabayllo")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^San Juan de Lurigancho/ }));
    expect(within(region()).getByText("Refuerzo SJL")).toBeInTheDocument();
  });
});
