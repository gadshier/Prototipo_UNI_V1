// Correcciones de la auditoría de T1 (tarea A1-C): casos límite de las reglas.
import { describe, expect, it } from "vitest";
import {
  aceptarOfertaDeEspera,
  atencionConvencional,
  bitacora,
  cancelarReserva,
  cerrarAvisoLiberadas,
  comprobarInvariantes,
  contadores,
  editarTurno,
  ocupacionTurnos,
  posicionEnEspera,
  reservar,
  simularAltaDemanda,
  simularDosALaVez,
  simularVencimiento,
  ultimasEntregas,
  validarEntrega,
} from "@/comedor/dominio";
import { crearSemilla } from "@/comedor/datos";
import { ALMUERZO, ANDREA, T2, exito, rechazo } from "./ayudas";

const libresEnTurnos = (e: ReturnType<typeof crearSemilla>) =>
  ocupacionTurnos(e, ALMUERZO).reduce((s, t) => s + t.libres, 0);

describe("auditoría de la lógica (A1-C)", () => {
  it("a) cancelarReserva recorta y pasa a mayúsculas el código, como la puerta", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(
      reservar(e0, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: T2 }),
    );
    const { estado: e2 } = exito(cancelarReserva(e1, { codigo: `  ${datos.reserva.codigo.toLowerCase()} ` }));
    expect(e2.reservas.find((r) => r.codigo === datos.reserva.codigo)?.estado).toBe("CANCELADA");
    expect(e2.eventos[e2.eventos.length - 1]).toMatchObject({
      tipo: "RESERVA_CANCELADA",
      reservaCodigo: datos.reserva.codigo,
    });
    expect(contadores(e2, ALMUERZO).disponibles).toBe(60);
  });

  it("b) quien recibe atención convencional sale de la lista de espera", () => {
    const e0 = crearSemilla();
    const primero = e0.espera[0].beneficiario;
    expect(posicionEnEspera(e0, ALMUERZO, primero)).toBe(1);
    const { estado } = exito(atencionConvencional(e0, { servicioId: ALMUERZO, modalidad: "COMEDOR", carnet: primero }));
    expect(posicionEnEspera(estado, ALMUERZO, primero)).toBeNull();
    expect(posicionEnEspera(estado, ALMUERZO, e0.espera[1].beneficiario)).toBe(1);
  });

  it("b) aceptarOfertaDeEspera salta a quien ya tiene ración", () => {
    const e0 = crearSemilla();
    const [primero, segundo] = e0.espera.map((x) => x.beneficiario);
    // Estado heredado: la primera recibió ración pero sigue en la lista (p. ej. guardado antes del arreglo).
    const conRacion = exito(atencionConvencional(e0, { servicioId: ALMUERZO, modalidad: "COMEDOR", carnet: primero })).estado;
    const heredado = { ...conRacion, espera: e0.espera };
    const { datos, estado } = exito(aceptarOfertaDeEspera(heredado, { servicioId: ALMUERZO }));
    expect(datos.reserva.beneficiario).toBe(segundo);
    expect(comprobarInvariantes(estado)).toEqual([]);

    // Si todos los que esperan ya tienen ración → ESPERA_VACIA.
    let todos = e0;
    for (const x of e0.espera) {
      todos = exito(atencionConvencional(todos, { servicioId: ALMUERZO, modalidad: "COMEDOR", carnet: x.beneficiario })).estado;
    }
    rechazo(aceptarOfertaDeEspera({ ...todos, espera: e0.espera }, { servicioId: ALMUERZO }), "ESPERA_VACIA");
  });

  it("c) ultimasEntregas y bitacora con n ≤ 0 devuelven una lista vacía", () => {
    const e0 = crearSemilla();
    expect(ultimasEntregas(e0, ALMUERZO, 0)).toEqual([]);
    expect(ultimasEntregas(e0, ALMUERZO, -3)).toEqual([]);
    expect(bitacora(e0, 0)).toEqual([]);
    expect(bitacora(e0, -1)).toEqual([]);
    expect(ultimasEntregas(e0, ALMUERZO, 2)).toHaveLength(2);
    expect(bitacora(e0, 2)).toHaveLength(2);
  });

  it("la bitácora guarda acortado un texto larguísimo leído en la puerta", () => {
    const e0 = crearSemilla();
    const e1 = rechazo(validarEntrega(e0, { texto: "x".repeat(5000), servicioId: ALMUERZO }), "CODIGO_NO_VALIDO");
    expect(e1.eventos[e1.eventos.length - 1].detalle.length).toBeLessThan(60);
  });

  it("d) cerrarAvisoLiberadas sin aviso devuelve el mismo estado", () => {
    const e0 = crearSemilla();
    expect(cerrarAvisoLiberadas(e0)).toBe(e0);
    const sinCampo = { ...e0 };
    delete (sinCampo as { avisoLiberadas?: unknown }).avisoLiberadas;
    expect(cerrarAvisoLiberadas(sinCampo)).toBe(sinCampo);
  });

  it("f) editarTurno no deja menos sitios libres en los turnos que raciones disponibles", () => {
    const e0 = crearSemilla();
    expect(libresEnTurnos(e0)).toBe(90);
    // Turno 13:30: 75 ocupados de 125. Bajarlo a 90 deja 0 + 15 + 25 + 15 = 55 sitios libres < 60 disponibles.
    const t4 = { turnoId: "hoy-almuerzo-t4", inicio: 810, fin: 840 };
    const rechazada = editarTurno(e0, { ...t4, capacidad: 90 });
    rechazo(rechazada, "BAJO_LO_COMPROMETIDO");
    if (!rechazada.resultado.ok) expect(rechazada.resultado.mensaje).toMatch(/turnos/i);
    expect(rechazada.estado).toBe(e0);
    // 95 deja exactamente 60 libres = 60 disponibles: se acepta.
    const { estado } = exito(editarTurno(e0, { ...t4, capacidad: 95 }));
    expect(libresEnTurnos(estado)).toBe(60);
    // Con los turnos justos, las simulaciones siguen dejando la demo en un estado coherente.
    const alta = exito(simularAltaDemanda(estado, { servicioId: ALMUERZO }));
    expect(contadores(alta.estado, ALMUERZO).disponibles).toBe(5);
    const dos = exito(simularDosALaVez(alta.estado, { servicioId: ALMUERZO }));
    expect(contadores(dos.estado, ALMUERZO).disponibles).toBe(0);
    expect(comprobarInvariantes(dos.estado)).toEqual([]);
  });

  it("f) dos a la vez sin turnos con sitio da un mensaje claro para el administrador", () => {
    const e0 = crearSemilla();
    // Estado imposible con las reglas actuales (turnos llenos y raciones libres), por si llega guardado.
    const servicios = e0.servicios.map((s) =>
      s.id === ALMUERZO ? { ...s, turnos: s.turnos.map((t, i) => ({ ...t, capacidad: [125, 110, 100, 75][i] })) } : s,
    );
    const salida = simularDosALaVez({ ...e0, servicios }, { servicioId: ALMUERZO });
    rechazo(salida, "TURNO_LLENO");
    if (!salida.resultado.ok) expect(salida.resultado.mensaje).toMatch(/todos los turnos/i);
    // El vencimiento libera un sitio de turno y una ración a la vez.
    exito(simularVencimiento({ ...e0, servicios }, { servicioId: ALMUERZO }));
  });
});
