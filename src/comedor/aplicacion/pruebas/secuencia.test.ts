import { describe, expect, it } from "vitest";
import * as reglas from "@/comedor/dominio";
import type { EstadoComedor, Salida } from "@/comedor/dominio";
import { CARNET_DEMO, CODIGO_RESERVA_DEMO, crearSemilla } from "@/comedor/datos";
import { ALMUERZO, ANDREA, T2 } from "./ayudas";

type Paso = [nombre: string, aplicar: (e: EstadoComedor) => Salida<object>];

const pasos: Paso[] = [
  ["reservar Andrea", (e) => reglas.reservar(e, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: T2 })],
  ["reservar repetido", (e) => reglas.reservar(e, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "LLEVAR", turnoId: T2 })],
  ["validar código demo", (e) => reglas.validarEntrega(e, { texto: CODIGO_RESERVA_DEMO, servicioId: ALMUERZO })],
  ["validar código demo otra vez", (e) => reglas.validarEntrega(e, { texto: CODIGO_RESERVA_DEMO, servicioId: ALMUERZO })],
  ["validar carnet demo", (e) => reglas.validarEntrega(e, { texto: CARNET_DEMO, servicioId: ALMUERZO })],
  ["convencional al carnet demo", (e) => reglas.atencionConvencional(e, { servicioId: ALMUERZO, modalidad: "COMEDOR", carnet: CARNET_DEMO })],
  ["convencional sin identificar", (e) => reglas.atencionConvencional(e, { servicioId: ALMUERZO, modalidad: "LLEVAR" })],
  [
    "vencer una del turno 13:00",
    (e) =>
      reglas.simularVencimiento(e, {
        servicioId: ALMUERZO,
        codigo: reglas.reservasConfirmadas(e, ALMUERZO).find((r) => r.turnoId === "hoy-almuerzo-t3")!.codigo,
      }),
  ],
  ["texto raro", (e) => reglas.validarEntrega(e, { texto: "???", servicioId: ALMUERZO })],
  ["intención", (e) => reglas.registrarIntencion(e, { servicioId: ALMUERZO, beneficiario: ANDREA })],
  ["cancelar Andrea", (e) => reglas.cancelarReserva(e, { codigo: reglas.reservaDe(e, ALMUERZO, ANDREA)?.codigo ?? "" })],
  ["cancelar otra vez", (e) => reglas.cancelarReserva(e, { codigo: reglas.reservaDe(e, ALMUERZO, ANDREA)?.codigo ?? "" })],
  ["validar Andrea sin reserva", (e) => reglas.validarEntrega(e, { texto: ANDREA, servicioId: ALMUERZO })],
  ["turno lleno", (e) => reglas.reservar(e, { servicioId: ALMUERZO, beneficiario: ANDREA, modalidad: "COMEDOR", turnoId: "hoy-almuerzo-t1" })],
  ["unirse a espera", (e) => reglas.unirseAEspera(e, { servicioId: ALMUERZO, beneficiario: ANDREA })],
  ["alta demanda", (e) => reglas.simularAltaDemanda(e, { servicioId: ALMUERZO })],
  ["cerrar almuerzo", (e) => reglas.cerrarReservas(e, { servicioId: ALMUERZO })],
  ["cerrar otra vez", (e) => reglas.cerrarReservas(e, { servicioId: ALMUERZO })],
  ["validar en cerrado", (e) => reglas.validarEntrega(e, { texto: reglas.reservasConfirmadas(e, ALMUERZO)[0].codigo, servicioId: ALMUERZO })],
  ["reabrir", (e) => reglas.abrirReservas(e, { servicioId: ALMUERZO })],
  ["dos a la vez", (e) => reglas.simularDosALaVez(e, { servicioId: ALMUERZO })],
  ["dos a la vez sin cupo", (e) => reglas.simularDosALaVez(e, { servicioId: ALMUERZO })],
  ["convencional sin cupo", (e) => reglas.atencionConvencional(e, { servicioId: ALMUERZO, modalidad: "COMEDOR" })],
];

describe("18. secuencia fija de operaciones válidas e inválidas", () => {
  it("tras cada paso se cumplen los invariantes a–e", () => {
    let estado = crearSemilla();
    const resultados: string[] = [];
    for (const [nombre, aplicar] of pasos) {
      const salida = aplicar(estado);
      estado = salida.estado;
      resultados.push(`${nombre}: ${salida.resultado.ok ? "ok" : salida.resultado.motivo}`);
      expect(reglas.comprobarInvariantes(estado), nombre).toEqual([]);
    }
    expect(resultados).toEqual([
      "reservar Andrea: ok",
      "reservar repetido: YA_TIENE_RACION",
      "validar código demo: ok",
      "validar código demo otra vez: YA_ENTREGADA",
      "validar carnet demo: ok",
      "convencional al carnet demo: YA_ENTREGADA",
      "convencional sin identificar: ok",
      "vencer una del turno 13:00: ok",
      "texto raro: CODIGO_NO_VALIDO",
      "intención: ok",
      "cancelar Andrea: ok",
      "cancelar otra vez: RESERVA_NO_VIGENTE",
      "validar Andrea sin reserva: SIN_RESERVA",
      "turno lleno: TURNO_LLENO",
      "unirse a espera: ok",
      "alta demanda: ok",
      "cerrar almuerzo: ok",
      "cerrar otra vez: TRANSICION_NO_PERMITIDA",
      "validar en cerrado: ok",
      "reabrir: ok",
      "dos a la vez: ok",
      "dos a la vez sin cupo: SIN_CUPO",
      "convencional sin cupo: SIN_CUPO",
    ]);
  });

  it("comprobarInvariantes detecta un estado roto", () => {
    const e = crearSemilla();
    const roto: EstadoComedor = { ...e, reservas: [...e.reservas, { ...e.reservas[0] }] };
    expect(reglas.comprobarInvariantes(roto).length).toBeGreaterThan(0);
  });
});
