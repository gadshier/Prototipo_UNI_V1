import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CARNET_DEMO,
  CODIGO_RESERVA_DEMO,
  acciones,
  almacen,
  fijarActor,
  selectores,
} from "@/comedor/aplicacion";
import { AccionesBarra } from "../AccionesBarra";
import { useEpocaReinicio } from "../componentes/reinicioPantallas";
import { PantallaAdmin } from "./PantallaAdmin";
import { PantallaEstudiante } from "./PantallaEstudiante";
import { PantallaOperador } from "./PantallaOperador";

let rutaMock = "/comedor/estudiante/";

vi.mock("next/navigation", () => ({
  usePathname: () => rutaMock,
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
});

describe("pantallas P0 del Comedor UNI", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    fijarActor("Sistema");
    rutaMock = "/comedor/estudiante/";
  });

  it("AccionesBarra fija el actor según la ruta y reinicia la demo", async () => {
    rutaMock = "/comedor/operador/";
    render(<AccionesBarra />);
    await waitFor(() => {
      acciones.validarEntrega(CARNET_DEMO, "hoy-almuerzo");
      expect(selectores.bitacora(almacen.getState(), 1)[0]?.actor).toBe("Operador");
    });

    // O1-C (G): el icono pide confirmación; «Cancelar» no reinicia y «Reiniciar ahora» sí.
    await userEvent.click(screen.getByRole("button", { name: /reiniciar demo/i }));
    await userEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(selectores.contadores(almacen.getState(), "hoy-almuerzo").entregadas).toBe(121);
    expect(screen.getByRole("button", { name: /reiniciar demo/i })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: /reiniciar demo/i }));
    await userEvent.click(await screen.findByRole("button", { name: "Reiniciar ahora" }));
    expect(selectores.contadores(almacen.getState(), "hoy-almuerzo").entregadas).toBe(120);
  });

  it("reservar desde la vista de estudiante muestra confirmación, QR y carnet", async () => {
    const user = userEvent.setup();
    render(<PantallaEstudiante />);

    expect(await screen.findByText("Almuerzo de hoy")).toBeInTheDocument();
    // O1-C: banda breve (sin cifra grande ni reloj), el menú antes de «Reservar ración»,
    // nutrición desplegable cerrada y sin «Tengo intención de asistir».
    expect(screen.getByLabelText("Disponibilidad del servicio")).toHaveTextContent(/60 disponibles/);
    expect(screen.getByLabelText("Disponibilidad del servicio")).toHaveTextContent(/Atención 12:00 · Reservas/);
    expect(screen.queryByText(/12:25/)).not.toBeInTheDocument();
    const menu = screen.getByText("Menú del servicio");
    const reservar = screen.getByRole("button", { name: /reservar ración/i });
    expect(menu.compareDocumentPosition(reservar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole("button", { name: /intención de asistir/i })).not.toBeInTheDocument();
    expect(screen.queryByText("No separa ración")).not.toBeInTheDocument();
    const nutricion = screen.getByRole("button", { name: /información nutricional de muestra/i });
    expect(nutricion).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Energía")).not.toBeInTheDocument();
    await user.click(nutricion);
    expect(nutricion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Energía")).toBeInTheDocument();
    await user.click(nutricion);
    expect(screen.queryByText("Energía")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reservar ración/i }));
    await user.click(screen.getByRole("radio", { name: /para llevar/i }));
    await user.click(screen.getByRole("button", { name: /continuar al turno/i }));

    const turnoLleno = screen.getByRole("radio", { name: /12:00 – 12:30/i });
    expect(turnoLleno).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: /12:30 – 13:00/i }));
    await user.click(screen.getByRole("button", { name: /revisar resumen/i }));
    await user.click(screen.getByRole("button", { name: /confirmar reserva/i }));

    expect(await screen.findByText(/tu carnet queda habilitado: pásalo en la puerta/i)).toBeInTheDocument();
    expect(screen.getByTitle(/código qr de reserva r-/i)).toBeInTheDocument();
    expect(screen.getByText(/código uni · 20260001B/i)).toBeInTheDocument();

    // Cancelar reserva con confirmación
    await user.click(screen.getByRole("button", { name: /cancelar reserva/i }));
    await user.click(screen.getByRole("button", { name: /sí, cancelar reserva/i }));
    expect(await screen.findByText("Cancelada")).toBeInTheDocument();
  });

  it("permite anotarse en lista de espera cuando no quedan cupos", async () => {
    const user = userEvent.setup();
    acciones.simularAltaDemanda("hoy-almuerzo");
    acciones.simularDosALaVez("hoy-almuerzo");

    render(<PantallaEstudiante />);
    expect(await screen.findByText("No quedan raciones disponibles")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /entrar a lista de espera/i }));
    expect(await screen.findByText(/estás en la lista de espera \(puesto 4\)/i)).toBeInTheDocument();
  });

  it("validar el carnet demo en la puerta muestra VÁLIDA y el segundo intento YA UTILIZADA", async () => {
    const user = userEvent.setup();
    render(<PantallaOperador />);

    const campo = await screen.findByLabelText(/pasa el carnet o escribe el código/i);
    expect(campo).toHaveFocus();

    // El reloj se fija para que la prueba no dependa de la velocidad de la máquina.
    const t0 = Date.now();
    const reloj = vi.spyOn(Date, "now").mockReturnValue(t0);

    // Primer pase con carnet demo
    await user.type(campo, `${CARNET_DEMO}{Enter}`);
    expect(screen.getByText("VÁLIDA")).toBeInTheDocument();

    // Un rebote del lector (la misma lectura al instante) se ignora: sigue VÁLIDA.
    reloj.mockReturnValue(t0 + 100);
    await user.type(campo, `${CARNET_DEMO}{Enter}`);
    expect(screen.getByText("VÁLIDA")).toBeInTheDocument();
    expect(campo).toHaveFocus();

    // Segundo intento real con el mismo carnet (pasado el margen de rebote de 400 ms)
    reloj.mockReturnValue(t0 + 550);
    await user.type(campo, `${CARNET_DEMO}{Enter}`);
    reloj.mockRestore();
    expect(screen.getByText("YA UTILIZADA")).toBeInTheDocument();
    expect(screen.getByText("Ración ya entregada")).toBeInTheDocument();

    // Código de reserva demo también funciona en 1 clic
    await user.click(screen.getByRole("button", { name: /usar código de reserva demo/i }));
    expect(screen.getByText("VÁLIDA")).toBeInTheDocument();
    expect(screen.getByText(CODIGO_RESERVA_DEMO)).toBeInTheDocument();

    // Código inválido
    await user.type(campo, "XYZ{Enter}");
    expect(screen.getByText("CÓDIGO NO VÁLIDO")).toBeInTheDocument();
    expect(campo).toHaveFocus();

    // Enviar vacío o solo espacios no cambia el resultado
    await user.type(campo, "   {Enter}");
    expect(screen.getByText("CÓDIGO NO VÁLIDO")).toBeInTheDocument();
    expect(campo).toHaveValue("");
  });

  it("puerta: insignia ligada al foco, rechazos con explicación y reinicio desde otra ventana", async () => {
    const user = userEvent.setup();
    render(<PantallaOperador />);
    const campo = await screen.findByLabelText(/pasa el carnet o escribe el código/i);
    expect(campo).toHaveAttribute("placeholder", `Ej. ${CARNET_DEMO} o ${CODIGO_RESERVA_DEMO}`);
    expect(screen.getByRole("button", { name: "Lector activo" })).toBeInTheDocument();

    // Al perder el foco no se dice «Lector en pausa» (O1-C, F): se ofrece «Activar lector»,
    // y un clic devuelve el foco al lector.
    campo.blur();
    const activar = await screen.findByRole("button", { name: "Activar lector" });
    expect(screen.queryByText(/lector en pausa/i)).not.toBeInTheDocument();
    await user.click(activar);
    expect(campo).toHaveFocus();
    expect(screen.getByRole("button", { name: "Lector activo" })).toBeInTheDocument();

    // La atención convencional queda oculta tras su interruptor (O1-C, F): ni en la tarjeta ni tras SIN_RESERVA.
    expect(screen.queryByRole("button", { name: /excepción: llegó sin reserva/i })).not.toBeInTheDocument();
    const sinReserva = almacen
      .getState()
      .beneficiarios.find((b) => !almacen.getState().reservas.some((r) => r.beneficiario === b.codigo && r.servicioId === "hoy-almuerzo"));
    if (sinReserva) {
      await user.type(campo, `${sinReserva.codigo}{Enter}`);
      expect(await screen.findByText("SIN RESERVA")).toBeInTheDocument();
      expect(screen.getByText(/invítalo a reservar desde su celular/i)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /atender sin reserva/i })).not.toBeInTheDocument();
    }

    // Un reinicio en otra ventana limpia el resultado que se ve en la puerta.
    await user.type(campo, "XYZ{Enter}");
    expect(screen.getByText("CÓDIGO NO VÁLIDO")).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "uni-comedor-v2", newValue: null }));
    });
    expect(await screen.findByText("Listo para verificar")).toBeInTheDocument();
    expect(screen.queryByText("CÓDIGO NO VÁLIDO")).not.toBeInTheDocument();

    // Igual con el anuncio común de reinicio (otro reinicio, pasado el margen que agrupa avisos).
    await new Promise((r) => setTimeout(r, 650));
    await user.type(await screen.findByLabelText(/pasa el carnet o escribe el código/i), "XYZ{Enter}");
    expect(screen.getByText("CÓDIGO NO VÁLIDO")).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "uni-reinicio", newValue: JSON.stringify({ claves: ["uni-comedor-v2"], t: 1 }) }),
      );
    });
    expect(await screen.findByText("Listo para verificar")).toBeInTheDocument();
  });

  it("un mismo reinicio que llega por dos vías remonta una sola vez", async () => {
    function Epoca() {
      return <p data-testid="epoca">{useEpocaReinicio()}</p>;
    }
    render(<Epoca />);
    await new Promise((r) => setTimeout(r, 650));
    const inicial = Number(screen.getByTestId("epoca").textContent);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "uni-comedor-v2", newValue: null }));
      window.dispatchEvent(
        new StorageEvent("storage", { key: "uni-reinicio", newValue: JSON.stringify({ claves: ["uni-comedor-v2"], t: 2 }) }),
      );
    });
    expect(Number(screen.getByTestId("epoca").textContent)).toBe(inicial + 1);
  });

  it("puerta: servicio no abierto y persona con reserva en la excepción tienen explicación", async () => {
    const user = userEvent.setup();
    render(<PantallaOperador />);
    const campo = await screen.findByLabelText(/pasa el carnet o escribe el código/i);
    // La reserva de la cena no es del servicio en curso: rechazo con explicación (nunca párrafo vacío).
    const cena = almacen.getState().reservas.find((r) => r.servicioId === "hoy-cena" && r.estado === "CONFIRMADA");
    if (cena) {
      await user.type(campo, `${cena.codigo}{Enter}`);
      const parrafos = screen.getAllByText(/./, { selector: "section[aria-live] p" });
      expect(parrafos.every((p) => (p.textContent ?? "").trim().length > 0)).toBe(true);
    }
  });

  it("el panel refleja la entrega en sus contadores y ejecuta las simulaciones", async () => {
    const user = userEvent.setup();

    // Se realiza una entrega desde la terminal del operador
    const resEntrega = acciones.validarEntrega(CARNET_DEMO, "hoy-almuerzo");
    expect(resEntrega.ok).toBe(true);

    render(<PantallaAdmin />);
    expect(await screen.findByText("Centro de control")).toBeInTheDocument();

    const seccionIndicadores = screen.getByLabelText("Indicadores del servicio");
    expect(within(seccionIndicadores).getByText("121")).toBeInTheDocument();
    expect(within(seccionIndicadores).getByText("319")).toBeInTheDocument();
    expect(within(seccionIndicadores).getByText("60")).toBeInTheDocument();

    // Simular vencimiento libera 1 ración (60 -> 61); un doble clic cuenta una vez
    await user.dblClick(screen.getByRole("button", { name: /simular vencimiento/i }));
    expect(within(seccionIndicadores).getByText("61")).toBeInTheDocument();
    expect(within(seccionIndicadores).getByText("1")).toBeInTheDocument();

    // Simular dos personas a la vez muestra confirmada, rechazada y la nota obligatoria
    await user.click(screen.getByRole("button", { name: /simular dos personas a la vez/i }));
    expect(screen.getByText(/resultado: dos solicitudes por la última ración/i)).toBeInTheDocument();
    expect(screen.getByText("Confirmada")).toBeInTheDocument();
    expect(screen.getByText("Sin cupo")).toBeInTheDocument();
    expect(
      screen.getByText(
        /simulación de la regla\. la garantía con miles de solicitudes reales la da el servidor de la fase contratada\./i,
      ),
    ).toBeInTheDocument();
  });
});
