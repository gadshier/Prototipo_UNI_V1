// Añadido A2. Reglas de «No recogidos»: filas y estados de cada fila.
import { describe, expect, it } from "vitest";
import { SEGUIMIENTO_NO_RECOGIDOS, crearSemilla } from "@/comedor/datos";
import {
  contadores,
  decidirNoRecogido,
  filasNoRecogidos,
  simularVencimiento,
  textoReincidencia,
  type DecisionNoRecogido,
  type EstadoComedor,
} from "@/comedor/dominio";

const INFO = SEGUIMIENTO_NO_RECOGIDOS;
const decidir = (e: EstadoComedor, codigo: string, decision: DecisionNoRecogido) =>
  decidirNoRecogido(e, { codigo, decision, info: INFO });

describe("filas de no recogidos", () => {
  it("la semilla da 12 filas (las vencidas del desayuno), todas por revisar, con justificación o «Sin justificar»", () => {
    const filas = filasNoRecogidos(crearSemilla(), INFO);
    expect(filas).toHaveLength(12);
    expect(filas.every((f) => f.estado === "POR_REVISAR" && f.tipo === "DESAYUNO")).toBe(true);
    expect(filas.filter((f) => f.justificacion).length).toBe(5);
    expect(filas.some((f) => f.justificacion === null)).toBe(true);
    expect(filas.some((f) => f.vez >= 2)).toBe(true);
    expect(filas[0]).toMatchObject({ codigo: "R-000021", turno: "06:00–08:00" });
    expect(filas[0].nombre).not.toBe("Sin identificar");
  });

  it("una reserva que vence en la sesión se suma arriba, sin justificar y por primera vez", () => {
    const venc = simularVencimiento(crearSemilla(), { servicioId: "hoy-almuerzo" }, "Administrador");
    const filas = filasNoRecogidos(venc.estado, INFO);
    expect(filas).toHaveLength(13);
    expect(filas[0]).toMatchObject({ tipo: "ALMUERZO", justificacion: null, vez: 1, estado: "POR_REVISAR" });
  });

  it("texto de reincidencia", () => {
    expect(textoReincidencia(2)).toBe("2.ª vez este mes");
  });
});

describe("estados de la fila", () => {
  const semilla = crearSemilla();
  const conJustificacion = filasNoRecogidos(semilla, INFO).find((f) => f.justificacion)!.codigo;
  const sinJustificacion = filasNoRecogidos(semilla, INFO).find((f) => !f.justificacion)!.codigo;
  const estadoDe = (e: EstadoComedor, codigo: string) => filasNoRecogidos(e, INFO).find((f) => f.codigo === codigo)?.estado;

  it("por revisar → justificación aceptada (solo si hay justificación)", () => {
    const s = decidir(semilla, conJustificacion, "JUSTIFICACION_ACEPTADA");
    expect(s.resultado.ok).toBe(true);
    expect(estadoDe(s.estado, conJustificacion)).toBe("JUSTIFICACION_ACEPTADA");

    const sin = decidir(semilla, sinJustificacion, "JUSTIFICACION_ACEPTADA");
    expect(sin.resultado.ok).toBe(false);
    if (!sin.resultado.ok) expect(sin.resultado.motivo).toBe("TRANSICION_NO_PERMITIDA");
    expect(sin.estado).toBe(semilla);
  });

  it("por revisar → falta registrada (con o sin justificación)", () => {
    for (const codigo of [conJustificacion, sinJustificacion]) {
      const s = decidir(semilla, codigo, "FALTA_REGISTRADA");
      expect(s.resultado.ok).toBe(true);
      expect(estadoDe(s.estado, codigo)).toBe("FALTA_REGISTRADA");
    }
  });

  it("una fila decidida no cambia más; un código desconocido o no vencido → NO_EXISTE", () => {
    const decidida = decidir(semilla, conJustificacion, "FALTA_REGISTRADA").estado;
    for (const d of ["JUSTIFICACION_ACEPTADA", "FALTA_REGISTRADA"] as const) {
      const s = decidir(decidida, conJustificacion, d);
      expect(s.resultado.ok).toBe(false);
      if (!s.resultado.ok) expect(s.resultado.motivo).toBe("TRANSICION_NO_PERMITIDA");
      expect(s.estado).toBe(decidida);
    }
    const confirmada = semilla.reservas.find((r) => r.estado === "CONFIRMADA")!.codigo;
    for (const codigo of ["R-999999", confirmada]) {
      const s = decidir(semilla, codigo, "FALTA_REGISTRADA");
      if (!s.resultado.ok) expect(s.resultado.motivo).toBe("NO_EXISTE");
      else throw new Error("Se esperaba NO_EXISTE");
    }
  });

  it("decidir no toca reservas, contadores, bitácora ni reloj", () => {
    const s = decidir(semilla, conJustificacion, "JUSTIFICACION_ACEPTADA").estado;
    expect(s.reservas).toBe(semilla.reservas);
    expect(s.eventos).toBe(semilla.eventos);
    expect(s.reloj).toBe(semilla.reloj);
    expect(contadores(s, "hoy-desayuno")).toEqual(contadores(semilla, "hoy-desayuno"));
  });
});
