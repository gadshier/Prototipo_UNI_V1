import { describe, expect, it } from "vitest";
import {
  cancelarReserva,
  contadores,
  estadoMostrado,
  registrarIntencion,
  reservar,
  tieneIntencion,
  unirseAEspera,
} from "@/comedor/dominio";
import { CARNET_DEMO, crearSemilla } from "@/comedor/datos";
import { ALMUERZO, ANDREA, T2, conDisponibles, exito, rechazo, sinRacion } from "./ayudas";

const base = { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR" as const, turnoId: T2 };

describe("reservar y cancelar", () => {
  it("2. reservar: disponibles −1, retenidas +1 y el reloj avanza 1 minuto", () => {
    const e0 = crearSemilla();
    const { estado, datos } = exito(reservar(e0, base, "Estudiante"));
    expect(contadores(estado, ALMUERZO).disponibles).toBe(59);
    expect(contadores(estado, ALMUERZO).retenidas).toBe(321);
    expect(estado.reloj).toBe(e0.reloj + 1);
    expect(datos.reserva.codigo).toBe(`R-${String(e0.siguienteReserva).padStart(6, "0")}`);
    expect(datos.reserva.estado).toBe("CONFIRMADA");
    expect(datos.reserva.creadaEn).toBe(e0.reloj);
    expect(estado.siguienteReserva).toBe(e0.siguienteReserva + 1);
    const ultimo = estado.eventos[estado.eventos.length - 1];
    expect(ultimo).toMatchObject({ tipo: "RESERVA_CREADA", actor: "Estudiante", reservaCodigo: datos.reserva.codigo });
  });

  it("3. cancelar: retenidas −1, disponibles +1; después puede volver a reservar", () => {
    const { estado: e1, datos } = exito(reservar(crearSemilla(), base));
    const { estado: e2 } = exito(cancelarReserva(e1, { codigo: datos.reserva.codigo }));
    expect(contadores(e2, ALMUERZO).retenidas).toBe(320);
    expect(contadores(e2, ALMUERZO).disponibles).toBe(60);
    expect(contadores(e2, ALMUERZO).canceladas).toBe(1);
    expect(e2.reloj).toBe(e1.reloj + 1);
    rechazo(cancelarReserva(e2, { codigo: datos.reserva.codigo }), "RESERVA_NO_VIGENTE");
    rechazo(cancelarReserva(e2, { codigo: "R-999999" }), "NO_EXISTE");
    const { estado: e3 } = exito(reservar(e2, base));
    expect(contadores(e3, ALMUERZO).retenidas).toBe(321);
  });

  it("cancelar una reserva entregada → YA_ENTREGADA", () => {
    const e = crearSemilla();
    const entregada = e.reservas.find((r) => r.servicioId === ALMUERZO && r.estado === "ENTREGADA")!;
    rechazo(cancelarReserva(e, { codigo: entregada.codigo }), "YA_ENTREGADA");
  });

  it("8. una ración por persona al reservar", () => {
    const e = crearSemilla();
    rechazo(reservar(e, { ...base, beneficiario: CARNET_DEMO }), "YA_TIENE_RACION");
    const entregada = e.reservas.find((r) => r.servicioId === ALMUERZO && r.estado === "ENTREGADA")!;
    rechazo(reservar(e, { ...base, beneficiario: entregada.beneficiario }), "YA_TIENE_RACION");
    const conv = e.entregas.find((x) => x.servicioId === ALMUERZO && x.canal === "CONVENCIONAL" && x.beneficiario)!;
    rechazo(reservar(e, { ...base, beneficiario: conv.beneficiario! }), "YA_TIENE_RACION");
  });

  it("10. con 2 disponibles la tercera reserva es SIN_CUPO; COMPLETO y vuelta a ABIERTO al cancelar", () => {
    let e = conDisponibles(crearSemilla(), 2);
    const [a, b, c] = sinRacion(e);
    e = exito(reservar(e, { ...base, beneficiario: a })).estado;
    const segunda = exito(reservar(e, { ...base, beneficiario: b }));
    e = segunda.estado;
    expect(contadores(e, ALMUERZO).disponibles).toBe(0);
    expect(estadoMostrado(e, ALMUERZO)).toBe("COMPLETO");
    expect(e.servicios.find((s) => s.id === ALMUERZO)?.estado).toBe("ABIERTO");
    const tercera = reservar(e, { ...base, beneficiario: c });
    expect(rechazo(tercera, "SIN_CUPO")).toBe(e);
    e = exito(cancelarReserva(e, { codigo: segunda.datos.reserva.codigo })).estado;
    expect(estadoMostrado(e, ALMUERZO)).toBe("ABIERTO");
  });

  it("13. turno lleno → TURNO_LLENO aunque haya raciones", () => {
    const e = crearSemilla();
    rechazo(reservar(e, { ...base, turnoId: "hoy-almuerzo-t1" }), "TURNO_LLENO");
  });

  it("orden de rechazos: NO_EXISTE antes que el resto", () => {
    const e = crearSemilla();
    rechazo(reservar(e, { ...base, servicioId: "no-hay" }), "NO_EXISTE");
    rechazo(reservar(e, { ...base, beneficiario: "99999999Z" }), "NO_EXISTE");
    rechazo(reservar(e, { ...base, turnoId: "hoy-cena-t1" }), "NO_EXISTE");
    rechazo(reservar(e, { ...base, servicioId: "hoy-cena", turnoId: "hoy-cena-t1" }), "SERVICIO_NO_ABIERTO");
    // YA_TIENE_RACION gana a SIN_CUPO y a TURNO_LLENO.
    const lleno = conDisponibles(e, 0);
    rechazo(reservar(lleno, { ...base, beneficiario: CARNET_DEMO, turnoId: "hoy-almuerzo-t1" }), "YA_TIENE_RACION");
    rechazo(reservar(lleno, { ...base, turnoId: "hoy-almuerzo-t1" }), "SIN_CUPO");
  });

  it("los rechazos no mueven el reloj ni cambian el estado", () => {
    const e = crearSemilla();
    const salida = reservar(e, { ...base, turnoId: "hoy-almuerzo-t1" });
    expect(salida.estado).toBe(e);
  });

  it("14. la intención no cambia ningún contador y se puede quitar", () => {
    const e0 = crearSemilla();
    const antes = contadores(e0, ALMUERZO);
    const { estado: e1 } = exito(registrarIntencion(e0, { servicioId: ALMUERZO, beneficiario: ANDREA }));
    expect(contadores(e1, ALMUERZO)).toEqual(antes);
    expect(tieneIntencion(e1, ALMUERZO, ANDREA)).toBe(true);
    const { estado: e2 } = exito(registrarIntencion(e1, { servicioId: ALMUERZO, beneficiario: ANDREA }));
    expect(tieneIntencion(e2, ALMUERZO, ANDREA)).toBe(false);
    rechazo(registrarIntencion(e0, { servicioId: "x", beneficiario: ANDREA }), "NO_EXISTE");
  });

  it("lista de espera: unirse, no repetir y salir al reservar", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(unirseAEspera(e0, { servicioId: ALMUERZO, beneficiario: ANDREA }));
    expect(datos.posicion).toBe(4);
    rechazo(unirseAEspera(e1, { servicioId: ALMUERZO, beneficiario: ANDREA }), "YA_EN_ESPERA");
    rechazo(unirseAEspera(e1, { servicioId: ALMUERZO, beneficiario: CARNET_DEMO }), "YA_TIENE_RACION");
    rechazo(unirseAEspera(e1, { servicioId: "hoy-cena", beneficiario: ANDREA }), "SERVICIO_NO_ABIERTO");
    const { estado: e2 } = exito(reservar(e1, base));
    expect(e2.espera.some((x) => x.beneficiario === ANDREA)).toBe(false);
  });
});
