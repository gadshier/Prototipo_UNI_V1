// Ayudas compartidas por las pruebas de las reglas del Comedor (solo se usan en *.test.ts).
import { expect } from "vitest";
import { tieneRacion, type EstadoComedor, type Resultado, type Salida } from "@/comedor/dominio";

export const ALMUERZO = "hoy-almuerzo";
export const ANDREA = "20260001B";
export const T2 = "hoy-almuerzo-t2";

/** Beneficiarios de la semilla sin ración en el servicio (Andrea y la lista de espera). */
export function sinRacion(estado: EstadoComedor, servicioId = ALMUERZO): string[] {
  return estado.beneficiarios.map((b) => b.codigo).filter((c) => !tieneRacion(estado, servicioId, c));
}

/** Comprueba que la regla tuvo éxito y devuelve el nuevo estado y los datos. */
export function exito<T>(salida: Salida<T>): { estado: EstadoComedor; datos: Extract<Resultado<T>, { ok: true }> } {
  const { resultado } = salida;
  if (!resultado.ok) throw new Error(`Se esperaba éxito y llegó ${resultado.motivo}: ${resultado.mensaje}`);
  return { estado: salida.estado, datos: resultado as Extract<Resultado<T>, { ok: true }> };
}

/** Comprueba un rechazo con su motivo y que el mensaje no está vacío. */
export function rechazo<T>(salida: Salida<T>, motivo: string): EstadoComedor {
  expect(salida.resultado.ok).toBe(false);
  if (!salida.resultado.ok) {
    expect(salida.resultado.motivo).toBe(motivo);
    expect(salida.resultado.mensaje.length).toBeGreaterThan(0);
  }
  return salida.estado;
}

/** Deja `disponibles = n` en el servicio con un ajuste de capacidad directo (solo pruebas). */
export function conDisponibles(estado: EstadoComedor, n: number, servicioId = ALMUERZO, actuales = 60): EstadoComedor {
  return {
    ...estado,
    ajustes: [...estado.ajustes, { servicioId, cantidad: n - actuales, motivo: "prueba", actor: "Prueba", hora: 0 }],
  };
}
