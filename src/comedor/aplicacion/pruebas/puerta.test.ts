import { describe, expect, it } from "vitest";
import {
  atencionConvencional,
  cancelarReserva,
  contadores,
  reservar,
  simularVencimiento,
  validarEntrega,
} from "@/comedor/dominio";
import { CARNET_DEMO, CODIGO_RESERVA_DEMO, crearSemilla } from "@/comedor/datos";
import { ALMUERZO, ANDREA, T2, conDisponibles, exito, rechazo } from "./ayudas";

const validar = (texto: string) => ({ texto, servicioId: ALMUERZO });

describe("validar en la puerta", () => {
  it("4. por código de reserva: entrega una vez; el segundo intento → YA_ENTREGADA", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(validarEntrega(e0, validar(CODIGO_RESERVA_DEMO), "Operador"));
    expect(datos.reserva.estado).toBe("ENTREGADA");
    expect(datos.turno.id).toBe(T2);
    expect(datos.beneficiario.codigo).toBe(datos.reserva.beneficiario);
    expect(contadores(e1, ALMUERZO).retenidas).toBe(319);
    expect(contadores(e1, ALMUERZO).entregadas).toBe(121);
    expect(e1.reloj).toBe(e0.reloj + 1);
    const entrega = e1.entregas[e1.entregas.length - 1];
    expect(entrega).toMatchObject({ canal: "DIGITAL", reservaCodigo: CODIGO_RESERVA_DEMO, hora: e0.reloj });

    // Se lee recortando y en mayúsculas.
    const segundo = validarEntrega(e1, validar(`  ${CODIGO_RESERVA_DEMO.toLowerCase()} `), "Operador");
    const e2 = rechazo(segundo, "YA_ENTREGADA");
    expect(contadores(e2, ALMUERZO)).toEqual(contadores(e1, ALMUERZO));
    expect(e2.reloj).toBe(e1.reloj);
    expect(e2.eventos).toHaveLength(e1.eventos.length + 1);
    expect(e2.eventos[e2.eventos.length - 1]).toMatchObject({
      tipo: "VALIDACION_RECHAZADA",
      actor: "Operador",
      reservaCodigo: CODIGO_RESERVA_DEMO,
    });
  });

  it("5. por carnet con reserva CONFIRMADA: mismo efecto; segundo pase → YA_ENTREGADA", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(validarEntrega(e0, validar(CARNET_DEMO)));
    expect(datos.beneficiario.codigo).toBe(CARNET_DEMO);
    expect(contadores(e1, ALMUERZO).retenidas).toBe(319);
    expect(contadores(e1, ALMUERZO).entregadas).toBe(121);
    expect(e1.reloj).toBe(e0.reloj + 1);
    const e2 = rechazo(validarEntrega(e1, validar(CARNET_DEMO), "Operador"), "YA_ENTREGADA");
    // Segundo pase: contadores y reloj intactos, y queda el intento en la bitácora.
    expect(contadores(e2, ALMUERZO)).toEqual(contadores(e1, ALMUERZO));
    expect(e2.reloj).toBe(e1.reloj);
    expect(e2.eventos).toHaveLength(e1.eventos.length + 1);
    expect(e2.eventos[e2.eventos.length - 1]).toMatchObject({ tipo: "VALIDACION_RECHAZADA", actor: "Operador" });
  });

  it("6. carnet sin reserva, formatos raros, códigos inexistentes y reservas no vigentes", () => {
    const e0 = crearSemilla();
    rechazo(validarEntrega(e0, validar(ANDREA)), "SIN_RESERVA");
    rechazo(validarEntrega(e0, validar("hola")), "CODIGO_NO_VALIDO");
    rechazo(validarEntrega(e0, validar("R-12")), "CODIGO_NO_VALIDO");
    rechazo(validarEntrega(e0, validar("R-999999")), "CODIGO_NO_VALIDO");
    rechazo(validarEntrega(e0, validar("99999999Z")), "CODIGO_NO_VALIDO");

    const { estado: e1, datos } = exito(
      reservar(e0, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "LLEVAR", turnoId: T2 }),
    );
    const e2 = exito(cancelarReserva(e1, { codigo: datos.reserva.codigo })).estado;
    rechazo(validarEntrega(e2, validar(datos.reserva.codigo)), "RESERVA_NO_VIGENTE");

    const e3 = exito(simularVencimiento(e0, { servicioId: ALMUERZO, codigo: CODIGO_RESERVA_DEMO })).estado;
    rechazo(validarEntrega(e3, validar(CODIGO_RESERVA_DEMO)), "RESERVA_NO_VIGENTE");

    // Reserva de otro servicio (vencida del desayuno) → RESERVA_NO_VIGENTE.
    const vencidaDesayuno = e0.reservas.find((r) => r.servicioId === "hoy-desayuno" && r.estado === "VENCIDA")!;
    rechazo(validarEntrega(e0, validar(vencidaDesayuno.codigo)), "RESERVA_NO_VIGENTE");
    // En un servicio PLANIFICADO no se valida nada.
    rechazo(validarEntrega(e0, { texto: CODIGO_RESERVA_DEMO, servicioId: "hoy-cena" }), "SERVICIO_NO_ABIERTO");
  });

  it("7. atención convencional: disponibles −1, entregadas +1; sin cupo → SIN_CUPO; para llevar del mismo total", () => {
    const e0 = crearSemilla();
    const { estado: e1, datos } = exito(atencionConvencional(e0, { servicioId: ALMUERZO, modalidad: "COMEDOR" }));
    expect(datos.entrega.beneficiario).toBeUndefined();
    expect(datos.entrega.canal).toBe("CONVENCIONAL");
    expect(contadores(e1, ALMUERZO).disponibles).toBe(59);
    expect(contadores(e1, ALMUERZO).entregadas).toBe(121);
    const { estado: e2 } = exito(atencionConvencional(e1, { servicioId: ALMUERZO, modalidad: "LLEVAR", carnet: ANDREA }));
    expect(contadores(e2, ALMUERZO).disponibles).toBe(58);
    expect(contadores(e2, ALMUERZO).paraLlevar).toBe(contadores(e1, ALMUERZO).paraLlevar + 1);
    const sinCupo = conDisponibles(crearSemilla(), 0);
    rechazo(atencionConvencional(sinCupo, { servicioId: ALMUERZO, modalidad: "COMEDOR" }), "SIN_CUPO");
    rechazo(atencionConvencional(e0, { servicioId: ALMUERZO, modalidad: "COMEDOR", carnet: "abc" }), "CODIGO_NO_VALIDO");
    rechazo(atencionConvencional(e0, { servicioId: ALMUERZO, modalidad: "COMEDOR", carnet: "99999999Z" }), "CODIGO_NO_VALIDO");
    rechazo(atencionConvencional(e0, { servicioId: "hoy-cena", modalidad: "COMEDOR" }), "SERVICIO_NO_ABIERTO");
  });

  it("8. una ración por persona en la puerta", () => {
    const e0 = crearSemilla();
    const conCarnet = { servicioId: ALMUERZO, modalidad: "COMEDOR" as const };
    const tiene = atencionConvencional(e0, { ...conCarnet, carnet: CARNET_DEMO });
    rechazo(tiene, "YA_TIENE_RACION");
    if (!tiene.resultado.ok) expect(tiene.resultado.mensaje).toBe("Tiene reserva: pasa su carnet");
    const e1 = exito(validarEntrega(e0, validar(CARNET_DEMO))).estado;
    rechazo(atencionConvencional(e1, { ...conCarnet, carnet: CARNET_DEMO }), "YA_ENTREGADA");
    const e2 = exito(atencionConvencional(e0, { ...conCarnet, carnet: ANDREA })).estado;
    rechazo(atencionConvencional(e2, { ...conCarnet, carnet: ANDREA }), "YA_ENTREGADA");
    rechazo(validarEntrega(e2, validar(ANDREA)), "YA_ENTREGADA");
  });
});
