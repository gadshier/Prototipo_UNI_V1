// Añadido A2. Reglas de «Menús por fecha»: fechas, estado mostrado y transiciones.
import { describe, expect, it } from "vitest";
import { crearSemilla } from "@/comedor/datos";
import {
  diaDeSemana,
  diasDeServicio,
  estadoInicialMenu,
  estadoMenuMostrado,
  fechaDeNumero,
  guardarMenu,
  lunesDeSemana,
  numeroDeDia,
  sumarDias,
  textoPublicacion,
  tituloSemana,
  type AccionMenu,
  type DatosGuardarMenu,
  type EstadoComedor,
  type EstadoMenuGuardado,
} from "@/comedor/dominio";

const HOY = "2026-11-23"; // lunes
const PLATOS = { entrada: "Sopa", principal: "Ají de gallina", bebidaPostre: "Chicha morada" };

function datos(fecha: string, accion: AccionMenu, estado: EstadoMenuGuardado, principal = PLATOS.principal): DatosGuardarMenu {
  return { fecha, tipo: "ALMUERZO", accion, platos: { ...PLATOS, principal }, hoy: HOY, base: { platos: PLATOS, estado } };
}

const conReloj = (reloj: number): EstadoComedor => ({ ...crearSemilla(), reloj });

describe("fechas de calendario (puras)", () => {
  it("ida y vuelta entre fecha y número de día, también al cambiar de mes y de año", () => {
    for (const f of ["1970-01-01", "2026-02-28", "2028-02-29", "2026-11-23", "2026-12-31"]) {
      expect(fechaDeNumero(numeroDeDia(f))).toBe(f);
    }
    expect(sumarDias("2026-11-30", 1)).toBe("2026-12-01");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("día de la semana, lunes de servicio (el domingo mira la semana siguiente) y títulos", () => {
    expect(diaDeSemana("2026-11-23")).toBe(0);
    expect(diaDeSemana("2026-11-22")).toBe(6);
    expect(lunesDeSemana("2026-11-28")).toBe("2026-11-23");
    expect(lunesDeSemana("2026-11-22")).toBe("2026-11-23");
    expect(diasDeServicio("2026-11-23")).toEqual([
      "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28",
    ]);
    expect(tituloSemana("2026-11-23")).toBe("Semana del 23 al 28 de noviembre de 2026");
    expect(tituloSemana("2026-11-30")).toBe("Semana del 30 de noviembre al 5 de diciembre de 2026");
    expect(textoPublicacion("2026-11-24")).toBe("Se publica el lunes 23 nov a las 18:00");
  });
});

describe("estado inicial y estado mostrado", () => {
  it("hasta mañana publicado, los dos días siguientes programado y después borrador", () => {
    expect(estadoInicialMenu("2026-11-20", HOY)).toBe("PUBLICADO");
    expect(estadoInicialMenu(HOY, HOY)).toBe("PUBLICADO");
    expect(estadoInicialMenu("2026-11-24", HOY)).toBe("PUBLICADO");
    expect(estadoInicialMenu("2026-11-25", HOY)).toBe("PROGRAMADO");
    expect(estadoInicialMenu("2026-11-26", HOY)).toBe("PROGRAMADO");
    expect(estadoInicialMenu("2026-11-27", HOY)).toBe("BORRADOR");
  });

  it("los días pasados se muestran servidos, sea cual sea su estado guardado", () => {
    for (const e of ["BORRADOR", "PROGRAMADO", "PUBLICADO"] as const) {
      expect(estadoMenuMostrado(e, "2026-11-21", HOY, 600)).toBe("SERVIDO");
    }
  });

  it("un programado para mañana se muestra publicado desde las 18:00 de hoy (reloj demo)", () => {
    expect(estadoMenuMostrado("PROGRAMADO", "2026-11-24", HOY, 17 * 60 + 59)).toBe("PROGRAMADO");
    expect(estadoMenuMostrado("PROGRAMADO", "2026-11-24", HOY, 18 * 60)).toBe("PUBLICADO");
    expect(estadoMenuMostrado("PROGRAMADO", "2026-11-25", HOY, 23 * 60)).toBe("PROGRAMADO");
  });
});

describe("transiciones de guardarMenu", () => {
  const FUTURO = "2026-11-27";
  const ok = (estado: EstadoComedor, d: DatosGuardarMenu) => {
    const s = guardarMenu(estado, d);
    if (!s.resultado.ok) throw new Error(s.resultado.mensaje);
    return { estado: s.estado, mostrado: s.resultado.estadoMenu };
  };

  it("borrador → programado → publicado, y guarda los platos recortados", () => {
    const e0 = conReloj(12 * 60);
    const a = ok(e0, datos(FUTURO, "PROGRAMAR", "BORRADOR", "  Seco de res  "));
    expect(a.mostrado).toBe("PROGRAMADO");
    expect(a.estado.menusPorFecha?.[`${FUTURO}|ALMUERZO`]).toEqual({
      platos: { ...PLATOS, principal: "Seco de res" },
      estado: "PROGRAMADO",
    });
    const b = ok(a.estado, datos(FUTURO, "PUBLICAR", "BORRADOR"));
    expect(b.mostrado).toBe("PUBLICADO");
  });

  it("borrador → publicado directo y programado → borrador («Guardar borrador»)", () => {
    const e0 = conReloj(12 * 60);
    expect(ok(e0, datos(FUTURO, "PUBLICAR", "BORRADOR")).mostrado).toBe("PUBLICADO");
    expect(ok(e0, datos(FUTURO, "BORRADOR", "PROGRAMADO")).mostrado).toBe("BORRADOR");
  });

  it("publicado: solo «Publicar ahora» (corrección); borrador y programar se rechazan sin cambiar nada", () => {
    const e0 = conReloj(12 * 60);
    for (const accion of ["BORRADOR", "PROGRAMAR"] as const) {
      const s = guardarMenu(e0, datos(FUTURO, accion, "PUBLICADO"));
      expect(s.resultado.ok).toBe(false);
      if (!s.resultado.ok) expect(s.resultado.motivo).toBe("TRANSICION_NO_PERMITIDA");
      expect(s.estado).toBe(e0);
    }
    expect(ok(e0, datos(FUTURO, "PUBLICAR", "PUBLICADO")).mostrado).toBe("PUBLICADO");
  });

  it("días servidos: ninguna acción", () => {
    const e0 = conReloj(12 * 60);
    for (const accion of ["BORRADOR", "PROGRAMAR", "PUBLICAR"] as const) {
      const s = guardarMenu(e0, datos("2026-11-21", accion, "PUBLICADO"));
      expect(s.resultado.ok).toBe(false);
      expect(s.estado).toBe(e0);
    }
  });

  it("programar cuando ya pasó la hora de publicación se rechaza (hoy, o mañana desde las 18:00)", () => {
    expect(guardarMenu(conReloj(12 * 60), datos(HOY, "PROGRAMAR", "BORRADOR")).resultado.ok).toBe(false);
    expect(guardarMenu(conReloj(12 * 60), datos("2026-11-24", "PROGRAMAR", "BORRADOR")).resultado.ok).toBe(true);
    expect(guardarMenu(conReloj(18 * 60), datos("2026-11-24", "PROGRAMAR", "BORRADOR")).resultado.ok).toBe(false);
  });

  it("sin plato principal se rechaza; nada cambia en reservas, bitácora ni reloj al guardar", () => {
    const e0 = conReloj(12 * 60);
    const vacio = guardarMenu(e0, datos(FUTURO, "BORRADOR", "BORRADOR", "   "));
    expect(vacio.resultado.ok).toBe(false);
    if (!vacio.resultado.ok) expect(vacio.resultado.motivo).toBe("MOTIVO_VACIO");
    const { estado } = ok(e0, datos(FUTURO, "PUBLICAR", "BORRADOR"));
    expect(estado.reloj).toBe(e0.reloj);
    expect(estado.eventos).toBe(e0.eventos);
    expect(estado.reservas).toBe(e0.reservas);
  });
});
