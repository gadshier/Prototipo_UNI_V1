import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import {
  MAX_CAPACIDAD_SERVICIO,
  MAX_CAPACIDAD_TURNO,
  MENSAJES,
  acciones,
  almacen,
  fijarActor,
  selectores,
} from "@/comedor/aplicacion";
import { PantallaEstudiante } from "./PantallaEstudiante";
import { reiniciarDemoComedor } from "../componentes/reinicioPantallas";
import { PantallaAdminAnalitica } from "./PantallaAdminAnalitica";
import { PantallaAdminCupos } from "./PantallaAdminCupos";
import { PantallaAdminEspera } from "./PantallaAdminEspera";

vi.mock("next/navigation", () => ({
  usePathname: () => "/comedor/admin/cupos/",
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  // El selector de Radix (ventana de edición, O1-C) usa captura de puntero y desplazamiento, que jsdom no trae.
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
});

type Usuario = ReturnType<typeof userEvent.setup>;

/** O1-C (I, J): turnos y ajuste viven en la ventana que abre «Editar»; devuelve la ventana. */
async function abrirEdicion(user: Usuario, servicio = "almuerzo de hoy") {
  await user.click(await screen.findByRole("button", { name: new RegExp(`^editar ${servicio}$`, "i") }));
  return within(await screen.findByRole("dialog", { name: new RegExp(`editar ${servicio}`, "i") }));
}

/** O1-C (K): el registro de cambios está cerrado al inicio; lo abre y devuelve su contenido. */
async function abrirRegistro(user: Usuario) {
  const boton = screen.getByRole("button", { name: /registro de cambios/i });
  if (boton.getAttribute("aria-expanded") !== "true") await user.click(boton);
  return within(screen.getByRole("region", { name: /registro de cambios/i }));
}

describe("pantallas P1 del administrador del Comedor UNI", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    fijarActor("Administrador");
    vi.clearAllMocks();
  });

  afterEach(() => {
    acciones.reiniciarDemo();
  });

  describe("PantallaAdminCupos", () => {
    it("muestra semilla, rechaza motivo vacío por toast, bloquea ajustes contradictorios y reinicia", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminCupos />);

      expect(await screen.findByText("Servicios, turnos y cupos")).toBeInTheDocument();
      expect(screen.getByText("Desayuno de hoy")).toBeInTheDocument();
      expect(screen.getByText("Almuerzo de hoy")).toBeInTheDocument();
      expect(screen.getByText("Cena de hoy")).toBeInTheDocument();
      // O1-C: sin rótulo «Editando», turnos y ajuste fuera de la página y registro cerrado al inicio.
      expect(screen.queryByText(/editando/i)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /aplicar ajuste/i })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /registro de cambios/i })).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("Sin cambios registrados todavía")).not.toBeInTheDocument();
      expect((await abrirRegistro(user)).getByText("Sin cambios registrados todavía")).toBeInTheDocument();

      let ventana = await abrirEdicion(user);
      expect(ventana.getByRole("heading", { name: "Editar almuerzo de hoy" })).toBeInTheDocument();
      expect(ventana.getByText("Turnos del servicio")).toBeInTheDocument();
      expect(ventana.getByText("Ajuste de capacidad")).toBeInTheDocument();

      // Rechazo por motivo vacío muestra MENSAJES.MOTIVO_VACIO por toast
      await user.click(ventana.getByRole("button", { name: /aplicar ajuste/i }));
      expect(toast.error).toHaveBeenCalledWith(MENSAJES.MOTIVO_VACIO);

      // Ajuste contradictorio (-100 cuando solo hay 60 disponibles) deshabilita el botón con su explicación
      const campoCantidad = ventana.getByLabelText(/variación de raciones/i);
      await user.clear(campoCantidad);
      await user.type(campoCantidad, "-100");
      expect(ventana.getByRole("button", { name: /aplicar ajuste/i })).toBeDisabled();
      expect(ventana.getByText(new RegExp(MENSAJES.BAJO_LO_COMPROMETIDO, "i"))).toBeInTheDocument();

      // Ajuste válido registra cambio con actor y motivo
      await user.click(ventana.getByRole("button", { name: "+10" }));
      await user.type(ventana.getByLabelText(/motivo del ajuste/i), "Demanda adicional de facultad");
      await user.click(ventana.getByRole("button", { name: /aplicar ajuste/i }));

      // Editor de turnos (ventana anidada): bloquea horas incoherentes y guarda edición válida
      const botonesEditar = ventana.getAllByRole("button", { name: /editar turno/i });
      await user.click(botonesEditar[1]);
      const campoFin = await screen.findByLabelText(/hora de fin/i);
      await user.clear(campoFin);
      await user.type(campoFin, "12:00");
      expect(screen.getByRole("button", { name: /guardar turno/i })).toBeDisabled();
      expect(screen.getByText(MENSAJES.HORAS_INCOHERENTES)).toBeInTheDocument();

      await user.clear(campoFin);
      await user.type(campoFin, "13:10");
      await user.click(screen.getByRole("button", { name: /guardar turno/i }));
      ventana = within(await screen.findByRole("dialog", { name: /editar almuerzo de hoy/i }));
      expect(await ventana.findByText(/12:30 – 13:10/i)).toBeInTheDocument();

      // Escape cierra la ventana: no queda «Editando» y el foco vuelve a su «Editar».
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByText(/editando/i)).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^editar almuerzo de hoy$/i })).toHaveFocus();
      const registro = await abrirRegistro(user);
      expect(registro.getByText("Demanda adicional de facultad")).toBeInTheDocument();
      expect(registro.getByText("Capacidad +10")).toBeInTheDocument();

      // Estado tras reiniciar (la pantalla se remonta: el registro vuelve a estar cerrado)
      act(() => {
        reiniciarDemoComedor();
      });
      expect((await abrirRegistro(user)).getByText("Sin cambios registrados todavía")).toBeInTheDocument();
      expect(selectores.contadores(almacen.getState(), "hoy-almuerzo").capacidad).toBe(500);
    });

    it("O1-C4: solo con teclado, Escape con «Editar turno» abierta cierra solo esa; el segundo cierra la ventana", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminCupos />);
      await screen.findByText("Servicios, turnos y cupos");
      screen.getByRole("button", { name: /^editar almuerzo de hoy$/i }).focus();
      await user.keyboard("{Enter}");
      const ventana = within(await screen.findByRole("dialog", { name: /^editar almuerzo de hoy$/i }));
      ventana.getAllByRole("button", { name: /editar turno/i })[1].focus();
      await user.keyboard("{Enter}");
      const anidada = await screen.findByRole("dialog", { name: "Editar turno" });
      expect(anidada).toHaveAttribute("data-ventana-anidada");

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog", { name: "Editar turno" })).not.toBeInTheDocument();
      expect(screen.getByRole("dialog", { name: /^editar almuerzo de hoy$/i })).toBeInTheDocument();

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^editar almuerzo de hoy$/i })).toHaveFocus();
    });

    it("O1-C4: la ventana de edición ignora Escape mientras haya una ventana anidada abierta (aunque Radix la crea la de arriba)", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminCupos />);
      await screen.findByText("Servicios, turnos y cupos");
      await user.click(screen.getByRole("button", { name: /^editar almuerzo de hoy$/i }));
      await screen.findByRole("dialog", { name: /^editar almuerzo de hoy$/i });
      // Estado de la falla: la anidada sigue en el DOM pero Radix toma a la padre como capa de arriba.
      const anidada = document.createElement("div");
      anidada.setAttribute("data-ventana-anidada", "");
      anidada.setAttribute("data-state", "open");
      document.body.appendChild(anidada);
      await user.keyboard("{Escape}");
      expect(screen.getByRole("dialog", { name: /^editar almuerzo de hoy$/i })).toBeInTheDocument();
      // Sin anidada abierta, Escape cierra la ventana y el foco vuelve a su «Editar».
      anidada.remove();
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^editar almuerzo de hoy$/i })).toHaveFocus();
    });

    it("topes: cifras enormes se bloquean con explicación en el ajuste y en el turno", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminCupos />);
      const ventana = await abrirEdicion(user);
      const campoCantidad = ventana.getByLabelText(/variación de raciones/i);
      expect(campoCantidad).toHaveAttribute("max", String(MAX_CAPACIDAD_SERVICIO - 500));
      await user.clear(campoCantidad);
      await user.type(campoCantidad, "100000");
      expect(ventana.getByRole("button", { name: /aplicar ajuste/i })).toBeDisabled();
      expect(ventana.getByText(new RegExp(`no puede pasar de ${MAX_CAPACIDAD_SERVICIO}`))).toBeInTheDocument();

      await user.click(ventana.getAllByRole("button", { name: /editar turno/i })[1]);
      const campoCapacidad = await screen.findByLabelText(/capacidad del turno/i);
      expect(campoCapacidad).toHaveAttribute("max", String(MAX_CAPACIDAD_TURNO));
      await user.clear(campoCapacidad);
      await user.type(campoCapacidad, "100000");
      expect(screen.getByRole("button", { name: /guardar turno/i })).toBeDisabled();
      expect(screen.getByText(new RegExp(`como máximo ${MAX_CAPACIDAD_TURNO} sitios\\.`))).toBeInTheDocument();
    });

    it("al cambiar de servicio no queda la alerta de error del anterior", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminCupos />);
      await screen.findByText("Servicios, turnos y cupos");
      const ventana = await abrirEdicion(user);
      // Motivo vacío: el dominio rechaza y aparece la alerta.
      await user.click(ventana.getByRole("button", { name: /aplicar ajuste/i }));
      expect(await ventana.findByText("Ajuste rechazado")).toBeInTheDocument();
      // Reabrir la ventana con otro servicio (cerrar y «Editar» en otra fila) no arrastra la alerta.
      await user.keyboard("{Escape}");
      const otra = await abrirEdicion(user, "desayuno de hoy");
      expect(otra.queryByText("Ajuste rechazado")).not.toBeInTheDocument();
      expect(otra.getAllByText(/desayuno de hoy · comprometidas/i).length).toBeGreaterThan(0);
    });

    it("O1-C (J): el selector de la ventana cambia el servicio que se edita sin cerrarla", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminCupos />);
      const ventana = await abrirEdicion(user);
      await user.click(ventana.getByRole("button", { name: /aplicar ajuste/i }));
      expect(await ventana.findByText("Ajuste rechazado")).toBeInTheDocument();
      await user.click(ventana.getByRole("combobox", { name: /servicio a editar/i }));
      await user.click(await screen.findByRole("option", { name: "Cena de hoy" }));
      const cena = within(await screen.findByRole("dialog", { name: /editar cena de hoy/i }));
      expect(cena.getByRole("heading", { name: "Editar cena de hoy" })).toBeInTheDocument();
      expect(cena.queryByText("Ajuste rechazado")).not.toBeInTheDocument();
      expect(cena.getAllByText(/cena de hoy · comprometidas/i).length).toBeGreaterThan(0);
      // Al cerrar, el foco vuelve al «Editar» del servicio que se estaba editando.
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^editar cena de hoy$/i })).toHaveFocus();
    });

    it("muestra estado vacío cuando no hay servicios", async () => {
      act(() => {
        almacen.setState((e) => ({ ...e, servicios: [] }));
      });
      render(<PantallaAdminCupos />);
      expect(await screen.findByText("Sin servicios cargados")).toBeInTheDocument();
    });
  });

  describe("PantallaAdminEspera", () => {
    it("muestra semilla, vence reserva, reasigna espera, publica aviso y reinicia", async () => {
      const user = userEvent.setup();
      render(<PantallaAdminEspera />);

      expect(await screen.findByText("Espera y raciones liberadas")).toBeInTheDocument();
      const seccionContadores = screen.getByLabelText("Estado de raciones del servicio");
      expect(within(seccionContadores).getByText("320")).toBeInTheDocument();
      expect(within(seccionContadores).getByText("60")).toBeInTheDocument();
      expect(within(seccionContadores).getByText("120")).toBeInTheDocument();
      expect(screen.getByText("Sin reserva seleccionada")).toBeInTheDocument();

      // Simular vencimiento en la primera fila de confirmadas
      const botonesVencer = screen.getAllByRole("button", { name: /simular vencimiento/i });
      await user.click(botonesVencer[0]);
      expect(within(seccionContadores).getByText("61")).toBeInTheDocument();

      // La línea de tiempo refleja Vencida y Liberada
      const etapas = screen.getByLabelText("Etapas de la ración");
      expect(within(etapas).getByText(/2\. vencida/i).closest("li")).toHaveClass("bg-verde-suave");
      expect(within(etapas).getByText(/3\. liberada/i).closest("li")).toHaveClass("bg-verde-suave");

      // Ofrecer y aceptar (simulado) reasigna de la lista de espera
      await user.click(screen.getByRole("button", { name: /ofrecer y aceptar \(simulado\)/i }));
      expect(await screen.findByText("Aceptada")).toBeInTheDocument();
      expect(within(etapas).getByText(/4\. reasignada/i).closest("li")).toHaveClass("bg-verde-suave");

      // Avisar raciones liberadas
      await user.click(screen.getByRole("button", { name: /avisar raciones liberadas/i }));
      expect(await screen.findByText(/aviso simulado activo/i)).toBeInTheDocument();

      // Estado tras reiniciar
      act(() => {
        reiniciarDemoComedor();
      });
      expect(await screen.findByText("Sin reserva seleccionada")).toBeInTheDocument();
      expect(within(screen.getByLabelText("Estado de raciones del servicio")).getByText("60")).toBeInTheDocument();
    });

    it("paginación: tras vaciar la última página, «Anterior» responde al primer clic", async () => {
      const user = userEvent.setup();
      act(() => {
        almacen.setState((e) => {
          let quedan = 21;
          const reservas = e.reservas.filter(
            (r) => !(r.servicioId === "hoy-almuerzo" && r.estado === "CONFIRMADA") || quedan-- > 0,
          );
          return { ...e, reservas };
        });
      });
      render(<PantallaAdminEspera />);
      await screen.findByText(/página 1 de 3/i);
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      expect(screen.getByText(/página 3 de 3/i)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /simular vencimiento de r-/i }));
      expect(await screen.findByText(/página 2 de 2/i)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Anterior" }));
      expect(screen.getByText(/página 1 de 2/i)).toBeInTheDocument();
    });

    it("paginación: tras vaciar la última página, si la lista vuelve a crecer la tabla no salta sola", async () => {
      const user = userEvent.setup();
      act(() => {
        almacen.setState((e) => {
          let quedan = 21;
          const reservas = e.reservas.filter(
            (r) => !(r.servicioId === "hoy-almuerzo" && r.estado === "CONFIRMADA") || quedan-- > 0,
          );
          return { ...e, reservas };
        });
      });
      render(<PantallaAdminEspera />);
      await screen.findByText(/página 1 de 3/i);
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      await user.click(screen.getByRole("button", { name: /simular vencimiento de r-/i }));
      expect(await screen.findByText(/página 2 de 2/i)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /ofrecer y aceptar \(simulado\)/i }));
      expect(await screen.findByText(/página 2 de 3/i)).toBeInTheDocument();
    });

    it("aviso de liberadas: solo con el servicio abierto; la banda del estudiante se va al agotarse", async () => {
      const user = userEvent.setup();
      act(() => {
        acciones.cerrarReservas("hoy-almuerzo");
      });
      const { unmount } = render(<PantallaAdminEspera />);
      const avisar = await screen.findByRole("button", { name: /avisar raciones liberadas/i });
      expect(avisar).toBeDisabled();
      expect(avisar).toHaveAccessibleDescription(/deshabilitado: este servicio no está abierto/i);
      act(() => {
        acciones.abrirReservas("hoy-almuerzo");
      });
      await user.click(screen.getByRole("button", { name: /avisar raciones liberadas/i }));
      unmount();

      render(<PantallaEstudiante />);
      expect(await screen.findByText(/hay cupos liberados en almuerzo de hoy/i)).toBeInTheDocument();
      act(() => {
        acciones.simularAltaDemanda("hoy-almuerzo");
        acciones.simularDosALaVez("hoy-almuerzo");
      });
      expect(screen.queryByText(/hay cupos liberados/i)).not.toBeInTheDocument();
    });

    it("deshabilita aviso y oferta sin cupo y renderiza estados vacíos correctamente", async () => {
      acciones.simularAltaDemanda("hoy-almuerzo");
      acciones.simularDosALaVez("hoy-almuerzo");

      render(<PantallaAdminEspera />);
      expect(await screen.findByText("Espera y raciones liberadas")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /avisar raciones liberadas/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /ofrecer y aceptar \(simulado\)/i })).toBeDisabled();

      act(() => {
        almacen.setState((e) => ({ ...e, espera: [], reservas: [] }));
      });
      expect(await screen.findByText("Lista de espera vacía")).toBeInTheDocument();
      expect(screen.getByText("Sin reservas confirmadas")).toBeInTheDocument();

      act(() => {
        almacen.setState((e) => ({ ...e, servicios: [] }));
      });
      expect(await screen.findByText("Sin servicios cargados")).toBeInTheDocument();
    });
  });

  describe("PantallaAdminAnalitica", () => {
    it("muestra analítica simulada sin NaN/undefined, con rótulo de pronóstico y reinicio", async () => {
      const { container } = render(<PantallaAdminAnalitica />);

      expect(await screen.findByText("Analítica ilustrativa")).toBeInTheDocument();
      expect(screen.getByText("Datos simulados")).toBeInTheDocument();
      expect(screen.getByText("Pronóstico del próximo día")).toBeInTheDocument();
      expect(screen.getByText("Simulación; no es un modelo de IA entrenado")).toBeInTheDocument();
      expect(screen.getByText("Fases futuras")).toBeInTheDocument();

      // Verifica totales iniciales de hoy (300 + 500 + 400 = 1200 preparadas, 282 + 120 = 402 entregadas)
      const seccionKpis = screen.getByLabelText("Indicadores de consumo");
      expect(within(seccionKpis).getAllByText("1200")).toHaveLength(2);
      expect(within(seccionKpis).getByText("402")).toBeInTheDocument();

      expect(container.textContent).not.toMatch(/\b(undefined|NaN|null)\b/);

      // Tras cambio y reinicio vuelve a la semilla
      act(() => {
        // +30 es el máximo que admiten los sitios libres de los turnos del almuerzo en la semilla.
        acciones.ajustarCapacidad("hoy-almuerzo", 30, "Prueba");
      });
      expect(within(screen.getByLabelText("Indicadores de consumo")).getByText("1230")).toBeInTheDocument();

      act(() => {
        reiniciarDemoComedor();
      });
      expect(within(screen.getByLabelText("Indicadores de consumo")).getAllByText("1200")).toHaveLength(2);
    });

    it("guarda división entre cero y muestra estado vacío cuando no hay servicios", async () => {
      act(() => {
        almacen.setState((e) => ({
          ...e,
          servicios: e.servicios.map((s) => ({ ...s, planificadas: 0 })),
          reservas: [],
          entregas: [],
          ajustes: [],
        }));
      });

      const { container } = render(<PantallaAdminAnalitica />);
      expect(await screen.findByText("0% de aprovechamiento")).toBeInTheDocument();
      expect(container.textContent).not.toMatch(/\b(undefined|NaN|null)\b/);

      act(() => {
        almacen.setState((e) => ({ ...e, servicios: [] }));
      });
      expect(await screen.findByText("Sin datos para analizar")).toBeInTheDocument();
    });
  });
});
