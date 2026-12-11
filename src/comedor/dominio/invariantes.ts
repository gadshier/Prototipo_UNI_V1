// Invariantes a–e. Se comprueban en las pruebas, no en ejecución.
import { contadores, ocupacion } from "./consultas";
import type { EstadoComedor } from "./tipos";

/** Devuelve la lista de invariantes rotos (vacía si todo cuadra). */
export function comprobarInvariantes(e: EstadoComedor): string[] {
  const errores: string[] = [];
  const reservaPorCodigo = new Map(e.reservas.map((r) => [r.codigo, r]));

  // a. Cada ENTREGADA tiene exactamente una entrega, y cada entrega DIGITAL apunta a una ENTREGADA.
  const entregasPorReserva = new Map<string, number>();
  for (const x of e.entregas) {
    if (x.reservaCodigo) entregasPorReserva.set(x.reservaCodigo, (entregasPorReserva.get(x.reservaCodigo) ?? 0) + 1);
    if (x.canal === "DIGITAL" && reservaPorCodigo.get(x.reservaCodigo ?? "")?.estado !== "ENTREGADA") {
      errores.push(`a: la entrega ${x.id} no apunta a una reserva ENTREGADA`);
    }
  }
  for (const r of e.reservas) {
    if (r.estado === "ENTREGADA" && entregasPorReserva.get(r.codigo) !== 1) {
      errores.push(`a: la reserva ${r.codigo} no tiene exactamente una entrega`);
    }
  }

  // b. Por servicio y beneficiario, como máximo una ración.
  const raciones = new Map<string, number>();
  const sumar = (clave: string) => raciones.set(clave, (raciones.get(clave) ?? 0) + 1);
  for (const r of e.reservas) if (r.estado === "CONFIRMADA") sumar(`${r.servicioId}|${r.beneficiario}`);
  for (const x of e.entregas) if (x.beneficiario) sumar(`${x.servicioId}|${x.beneficiario}`);
  for (const [clave, n] of raciones) if (n > 1) errores.push(`b: ${clave} tiene ${n} raciones`);

  // c. Códigos de reserva únicos.
  if (reservaPorCodigo.size !== e.reservas.length) errores.push("c: hay códigos de reserva repetidos");

  for (const servicio of e.servicios) {
    // d. Ocupación de cada turno ≤ su capacidad.
    for (const turno of servicio.turnos) {
      const ocupados = ocupacion(e, turno.id);
      if (ocupados > turno.capacidad) errores.push(`d: el turno ${turno.id} tiene ${ocupados} de ${turno.capacidad}`);
    }
    // e. disponibles ≥ 0.
    const { disponibles } = contadores(e, servicio.id);
    if (disponibles < 0) errores.push(`e: ${servicio.id} tiene ${disponibles} disponibles`);
  }
  return errores;
}
