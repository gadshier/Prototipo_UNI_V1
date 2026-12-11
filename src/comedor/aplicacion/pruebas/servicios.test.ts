import { describe, expect, it } from "vitest";
import {
  abrirReservas,
  atencionConvencional,
  cambiarServicioEnCurso,
  cancelarReserva,
  cerrarReservas,
  contadores,
  estadoMostrado,
  reservar,
  simularVencimiento,
  validarEntrega,
} from "@/comedor/dominio";
import { CODIGO_RESERVA_DEMO, crearSemilla } from "@/comedor/datos";
import { ALMUERZO, ANDREA, T2, exito, rechazo } from "./ayudas";

describe("servicios y vencimientos", () => {
  it("9. vencimiento: retenidas −1, disponibles +1, evento; libera una sola ración", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(simularVencimiento(e0, { servicioId: ALMUERZO }, "Administrador"));
    expect(datos.reserva.estado).toBe("VENCIDA");
    expect(datos.reserva.cerradaEn).toBe(e0.reloj);
    expect(contadores(e1, ALMUERZO).retenidas).toBe(319);
    expect(contadores(e1, ALMUERZO).disponibles).toBe(61);
    expect(contadores(e1, ALMUERZO).noShow).toBe(1);
    expect(e1.reservas.filter((r) => r.estado === "VENCIDA").length).toBe(
      e0.reservas.filter((r) => r.estado === "VENCIDA").length + 1,
    );
    expect(e1.eventos[e1.eventos.length - 1]).toMatchObject({ tipo: "RESERVA_VENCIDA", reservaCodigo: datos.reserva.codigo });
    // Sin código vence la CONFIRMADA de menor código del servicio.
    const menor = e0.reservas
      .filter((r) => r.servicioId === ALMUERZO && r.estado === "CONFIRMADA")
      .map((r) => r.codigo)
      .sort()[0];
    expect(datos.reserva.codigo).toBe(menor);
  });

  it("vencimiento sin código respeta a la estudiante en sesión y valida el código dado", () => {
    let e = crearSemilla();
    const { estado, datos } = exito(
      reservar(e, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: T2 }),
    );
    e = estado;
    const confirmadas = e.reservas.filter((r) => r.servicioId === ALMUERZO && r.estado === "CONFIRMADA").length;
    for (let i = 0; i < confirmadas - 1; i++) e = exito(simularVencimiento(e, { servicioId: ALMUERZO })).estado;
    rechazo(simularVencimiento(e, { servicioId: ALMUERZO }), "NO_EXISTE");
    expect(e.reservas.find((r) => r.codigo === datos.reserva.codigo)?.estado).toBe("CONFIRMADA");
    rechazo(simularVencimiento(e, { servicioId: ALMUERZO, codigo: "R-999999" }), "NO_EXISTE");
    rechazo(simularVencimiento(e, { servicioId: ALMUERZO, codigo: CODIGO_RESERVA_DEMO }), "RESERVA_NO_VIGENTE");
    rechazo(simularVencimiento(e, { servicioId: "hoy-cena" }), "SERVICIO_NO_ABIERTO");
  });

  it("15. estados del servicio y sus transiciones", () => {
    const e0 = crearSemilla();
    const reservaCena = { servicioId: "hoy-cena", beneficiario: ANDREA, modalidad: "COMEDOR" as const, turnoId: "hoy-cena-t1" };
    rechazo(reservar(e0, reservaCena), "SERVICIO_NO_ABIERTO");
    rechazo(cerrarReservas(e0, { servicioId: "hoy-cena" }), "TRANSICION_NO_PERMITIDA");
    rechazo(abrirReservas(e0, { servicioId: ALMUERZO }), "TRANSICION_NO_PERMITIDA");
    rechazo(abrirReservas(e0, { servicioId: "no-hay" }), "NO_EXISTE");

    const e1 = exito(abrirReservas(e0, { servicioId: "hoy-cena" })).estado;
    expect(estadoMostrado(e1, "hoy-cena")).toBe("ABIERTO");
    expect(e1.reloj).toBe(e0.reloj + 1);
    exito(reservar(e1, reservaCena));

    const e2 = exito(cerrarReservas(e1, { servicioId: ALMUERZO })).estado;
    expect(estadoMostrado(e2, ALMUERZO)).toBe("CERRADO");
    rechazo(
      reservar(e2, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: T2 }),
      "SERVICIO_NO_ABIERTO",
    );
    // En CERRADO se valida; cerrar no vence reservas.
    expect(contadores(e2, ALMUERZO).retenidas).toBe(320);
    exito(validarEntrega(e2, { texto: CODIGO_RESERVA_DEMO, servicioId: ALMUERZO }));
    // En CERRADO también hay atención convencional y se puede cancelar.
    const conv = exito(atencionConvencional(e2, { servicioId: ALMUERZO, modalidad: "COMEDOR" })).estado;
    expect(contadores(conv, ALMUERZO).disponibles).toBe(contadores(e2, ALMUERZO).disponibles - 1);
    const cancelada = exito(cancelarReserva(e2, { codigo: CODIGO_RESERVA_DEMO })).estado;
    expect(contadores(cancelada, ALMUERZO).disponibles).toBe(contadores(e2, ALMUERZO).disponibles + 1);
    const e3 = exito(abrirReservas(e2, { servicioId: ALMUERZO })).estado;
    expect(estadoMostrado(e3, ALMUERZO)).toBe("ABIERTO");
  });

  it("cambiar el servicio en curso no mueve el reloj", () => {
    const e0 = crearSemilla();
    const { estado } = exito(cambiarServicioEnCurso(e0, { servicioId: "hoy-desayuno" }));
    expect(estado.servicioEnCursoId).toBe("hoy-desayuno");
    expect(estado.reloj).toBe(e0.reloj);
    rechazo(cambiarServicioEnCurso(e0, { servicioId: "no-hay" }), "NO_EXISTE");
  });

  it("16. los servicios de hoy y de mañana tienen conteos independientes", () => {
    const e0 = crearSemilla();
    const e1 = exito(abrirReservas(e0, { servicioId: "manana-almuerzo" })).estado;
    const e2 = exito(
      reservar(e1, { servicioId: "manana-almuerzo", beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: "manana-almuerzo-t1" }),
    ).estado;
    expect(contadores(e2, "manana-almuerzo").retenidas).toBe(1);
    expect(contadores(e2, "manana-almuerzo").disponibles).toBe(499);
    expect(contadores(e2, ALMUERZO)).toEqual(contadores(e0, ALMUERZO));
    // La misma persona puede reservar hoy también.
    exito(reservar(e2, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: T2 }));
  });
});
