// Casos de uso del Comedor: aplican las reglas puras del dominio al almacén.
// Único lugar que cambia el estado. Se pueden llamar fuera de React.
import * as reglas from "@/comedor/dominio";
import type {
  Beneficiario,
  Entrega,
  EstadoComedor,
  Modalidad,
  Reserva,
  Resultado,
  Salida,
  Turno,
} from "@/comedor/dominio";
import { actor, almacen } from "./almacen";

/** Corre una regla con el estado actual y el actor activo, y guarda el estado nuevo si cambió. */
function ejecutar<T>(regla: (estado: EstadoComedor, actor: string) => Salida<T>): Resultado<T> {
  const actual = almacen.getState();
  const salida = regla(actual, actor());
  const resultado = salida.resultado;
  // El aviso de liberadas caduca al cerrar o agotar su servicio: se borra para que no resucite.
  const estado = salida.estado === actual ? actual : reglas.depurarAvisoLiberadas(salida.estado);
  if (estado !== actual) almacen.setState(estado);
  return resultado;
}

/** Firmas de las acciones públicas que usa la interfaz. */
export type AccionesComedor = {
  registrarIntencion(servicioId: string, beneficiario: string): Resultado;
  reservar(servicioId: string, beneficiario: string, modalidad: Modalidad, turnoId: string): Resultado<{ reserva: Reserva }>;
  cancelarReserva(codigo: string): Resultado;
  validarEntrega(texto: string, servicioId: string): Resultado<{ reserva: Reserva; beneficiario: Beneficiario; turno: Turno }>;
  atencionConvencional(servicioId: string, modalidad: Modalidad, carnet?: string): Resultado<{ entrega: Entrega }>;
  simularVencimiento(servicioId: string, codigo?: string): Resultado<{ reserva: Reserva }>;
  unirseAEspera(servicioId: string, beneficiario: string): Resultado<{ posicion: number }>;
  abrirReservas(servicioId: string): Resultado;
  cerrarReservas(servicioId: string): Resultado;
  cambiarServicioEnCurso(servicioId: string): Resultado;
  simularAltaDemanda(servicioId: string): Resultado<{ creadas: number }>;
  simularDosALaVez(servicioId: string): Resultado<{ confirmada: Reserva; rechazada: { beneficiario: Beneficiario; motivo: "SIN_CUPO" } }>;
  reiniciarDemo(): void;
  // P1
  aceptarOfertaDeEspera(servicioId: string): Resultado<{ reserva: Reserva }>;
  ajustarCapacidad(servicioId: string, cantidad: number, motivo: string): Resultado;
  editarTurno(turnoId: string, inicio: number, fin: number, capacidad: number): Resultado;
  avisarRacionesLiberadas(servicioId: string): Resultado;
  cerrarAvisoLiberadas(): void;
};

export const acciones: AccionesComedor = {
  registrarIntencion: (servicioId: string, beneficiario: string): Resultado =>
    ejecutar((e, a) => reglas.registrarIntencion(e, { servicioId, beneficiario }, a)),

  reservar: (servicioId: string, beneficiario: string, modalidad: Modalidad, turnoId: string) =>
    ejecutar((e, a) => reglas.reservar(e, { servicioId, beneficiario, modalidad, turnoId }, a)),

  cancelarReserva: (codigo: string): Resultado => ejecutar((e, a) => reglas.cancelarReserva(e, { codigo }, a)),

  validarEntrega: (texto: string, servicioId: string) =>
    ejecutar((e, a) => reglas.validarEntrega(e, { texto, servicioId }, a)),

  atencionConvencional: (servicioId: string, modalidad: Modalidad, carnet?: string) =>
    ejecutar((e, a) => reglas.atencionConvencional(e, { servicioId, modalidad, carnet }, a)),

  simularVencimiento: (servicioId: string, codigo?: string) =>
    ejecutar((e, a) => reglas.simularVencimiento(e, { servicioId, codigo }, a)),

  unirseAEspera: (servicioId: string, beneficiario: string) =>
    ejecutar((e, a) => reglas.unirseAEspera(e, { servicioId, beneficiario }, a)),

  abrirReservas: (servicioId: string): Resultado => ejecutar((e, a) => reglas.abrirReservas(e, { servicioId }, a)),

  cerrarReservas: (servicioId: string): Resultado => ejecutar((e, a) => reglas.cerrarReservas(e, { servicioId }, a)),

  cambiarServicioEnCurso: (servicioId: string): Resultado =>
    ejecutar((e, a) => reglas.cambiarServicioEnCurso(e, { servicioId }, a)),

  simularAltaDemanda: (servicioId: string) => ejecutar((e, a) => reglas.simularAltaDemanda(e, { servicioId }, a)),

  simularDosALaVez: (servicioId: string) => ejecutar((e, a) => reglas.simularDosALaVez(e, { servicioId }, a)),

  /** Vuelve a la semilla exacta. No cambia el rol (el rol es la ruta). */
  reiniciarDemo: (): void => almacen.getState().reiniciarDemo(),

  // P1
  aceptarOfertaDeEspera: (servicioId: string) => ejecutar((e, a) => reglas.aceptarOfertaDeEspera(e, { servicioId }, a)),

  ajustarCapacidad: (servicioId: string, cantidad: number, motivo: string): Resultado =>
    ejecutar((e, a) => reglas.ajustarCapacidad(e, { servicioId, cantidad, motivo }, a)),

  editarTurno: (turnoId: string, inicio: number, fin: number, capacidad: number): Resultado =>
    ejecutar((e, a) => reglas.editarTurno(e, { turnoId, inicio, fin, capacidad }, a)),

  avisarRacionesLiberadas: (servicioId: string): Resultado =>
    ejecutar((e, a) => reglas.avisarRacionesLiberadas(e, { servicioId }, a)),

  cerrarAvisoLiberadas: (): void => almacen.setState(reglas.cerrarAvisoLiberadas(almacen.getState())),
};
