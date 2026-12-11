import { beforeEach, describe, expect, it } from "vitest";
import { crearSemilla } from "@/comedor/datos";
import {
  CARNET_DEMO,
  CODIGO_RESERVA_DEMO,
  MENSAJES,
  UMBRAL_POCAS,
  acciones,
  almacen,
  fijarActor,
  formatearHora,
  selectores,
  type EstadoComedor,
} from "@/comedor/aplicacion";

const datos = (): EstadoComedor => {
  const { reiniciarDemo: _omitido, ...resto } = almacen.getState();
  void _omitido;
  return resto;
};

describe("interfaz pública del Comedor", () => {
  beforeEach(() => {
    acciones.reiniciarDemo();
    fijarActor("Sistema");
  });

  it("A1-C4: el aviso de liberadas se borra al cerrar o agotar su servicio y no resucita", () => {
    const vigente = () => selectores.avisoLiberadasVigente(almacen.getState());
    // Cerrar el servicio del aviso lo borra; reabrir no lo trae de vuelta.
    expect(acciones.avisarRacionesLiberadas("hoy-almuerzo").ok).toBe(true);
    expect(vigente()?.servicioId).toBe("hoy-almuerzo");
    acciones.cerrarReservas("hoy-almuerzo");
    expect(almacen.getState().avisoLiberadas).toBeNull();
    acciones.abrirReservas("hoy-almuerzo");
    expect(vigente()).toBeNull();
    // Agotar lo borra (el aviso viejo no resucita). Desde O1-C (letra L) un vencimiento posterior
    // libera la ración y publica un aviso NUEVO, solo, con la hora del vencimiento.
    expect(acciones.avisarRacionesLiberadas("hoy-almuerzo").ok).toBe(true);
    acciones.simularAltaDemanda("hoy-almuerzo");
    expect(vigente()?.servicioId).toBe("hoy-almuerzo");
    acciones.simularDosALaVez("hoy-almuerzo");
    expect(almacen.getState().avisoLiberadas).toBeNull();
    const horaVencimiento = almacen.getState().reloj;
    acciones.simularVencimiento("hoy-almuerzo");
    expect(selectores.contadores(almacen.getState(), "hoy-almuerzo").disponibles).toBe(1);
    expect(vigente()).toEqual({ servicioId: "hoy-almuerzo", hora: horaVencimiento });
    // Con el servicio cerrado, vencer libera la ración pero no publica aviso (nadie podría reservar).
    acciones.cerrarReservas("hoy-almuerzo");
    expect(almacen.getState().avisoLiberadas).toBeNull();
    acciones.simularVencimiento("hoy-almuerzo");
    expect(almacen.getState().avisoLiberadas).toBeNull();
    acciones.abrirReservas("hoy-almuerzo");
    expect(vigente()).toBeNull();
    // Cambios en otro servicio no tocan un aviso vigente.
    expect(acciones.avisarRacionesLiberadas("hoy-almuerzo").ok).toBe(true);
    acciones.cerrarReservas("hoy-cena");
    expect(vigente()?.servicioId).toBe("hoy-almuerzo");
    // Un estado guardado con un aviso caducado no se muestra (criterio único del selector).
    const caducado = { ...almacen.getState(), avisoLiberadas: { servicioId: "hoy-desayuno", hora: 0 } };
    expect(selectores.avisoLiberadasVigente(caducado)).toBeNull();
  });

  it("17. reiniciarDemo deja el estado idéntico a la semilla (incluido el aviso)", () => {
    fijarActor("Estudiante");
    acciones.reservar("hoy-almuerzo", "20260001B", "COMEDOR", "hoy-almuerzo-t2");
    acciones.validarEntrega(CODIGO_RESERVA_DEMO, "hoy-almuerzo");
    acciones.avisarRacionesLiberadas("hoy-almuerzo");
    acciones.cambiarServicioEnCurso("hoy-desayuno");
    expect(datos()).not.toEqual(crearSemilla());
    acciones.reiniciarDemo();
    expect(datos()).toEqual(crearSemilla());
    expect(almacen.getState().avisoLiberadas).toBeNull();
    expect(typeof almacen.getState().reiniciarDemo).toBe("function");
  });

  it("las acciones cambian el almacén y el actor sale de fijarActor", () => {
    fijarActor("Operador");
    const r = acciones.validarEntrega(CARNET_DEMO, "hoy-almuerzo");
    expect(r.ok).toBe(true);
    const ultimo = selectores.bitacora(almacen.getState(), 1)[0];
    expect(ultimo).toMatchObject({ tipo: "ENTREGA_DIGITAL", actor: "Operador" });
    const rechazo = acciones.validarEntrega(CARNET_DEMO, "hoy-almuerzo");
    expect(rechazo).toEqual({ ok: false, motivo: "YA_ENTREGADA", mensaje: MENSAJES.YA_ENTREGADA });
  });

  it("los selectores devuelven la misma referencia si el estado no cambió", () => {
    const e = almacen.getState();
    expect(selectores.contadores(e, "hoy-almuerzo")).toBe(selectores.contadores(e, "hoy-almuerzo"));
    expect(selectores.ocupacionTurnos(e, "hoy-almuerzo")).toBe(selectores.ocupacionTurnos(e, "hoy-almuerzo"));
    expect(selectores.bitacora(e, 5)).toBe(selectores.bitacora(e, 5));
    expect(selectores.serieHoraria(e, "hoy-almuerzo")).toBe(selectores.serieHoraria(e, "hoy-almuerzo"));
    expect(selectores.ultimasEntregas(e, "hoy-almuerzo", 5)).toBe(selectores.ultimasEntregas(e, "hoy-almuerzo", 5));
    expect(selectores.listaEspera(e, "hoy-almuerzo")).toBe(selectores.listaEspera(e, "hoy-almuerzo"));
    expect(selectores.reservasConfirmadas(e, "hoy-almuerzo")).toBe(selectores.reservasConfirmadas(e, "hoy-almuerzo"));
    expect(selectores.lineaDeTiempo(e, CODIGO_RESERVA_DEMO)).toBe(selectores.lineaDeTiempo(e, CODIGO_RESERVA_DEMO));
    acciones.registrarIntencion("hoy-almuerzo", "20260001B");
    expect(selectores.contadores(almacen.getState(), "hoy-almuerzo")).not.toBe(selectores.contadores(e, "hoy-almuerzo"));
  });

  it("selectores de lectura para las pantallas", () => {
    const e = almacen.getState();
    expect(selectores.estadoMostrado(e, "hoy-almuerzo")).toBe("ABIERTO");
    expect(selectores.nivelDisponibilidad(e, "hoy-almuerzo")).toBe("HAY");
    expect(selectores.nivelDisponibilidad(e, "hoy-desayuno")).toBe("POCAS");
    expect(selectores.tieneRacion(e, "hoy-almuerzo", CARNET_DEMO)).toBe(true);
    expect(selectores.posicionEnEspera(e, "hoy-almuerzo", "20260001B")).toBeNull();
    expect(selectores.listaEspera(e, "hoy-almuerzo")).toHaveLength(3);
    expect(selectores.listaEspera(e, "hoy-almuerzo")[0].nombre.length).toBeGreaterThan(0);
    const ultimas = selectores.ultimasEntregas(e, "hoy-almuerzo", 4);
    expect(ultimas).toHaveLength(4);
    expect(ultimas[0].hora).toBeGreaterThanOrEqual(ultimas[3].hora);
    expect(selectores.bitacora(e, 50)).toHaveLength(12);
    expect(selectores.reservasConfirmadas(e, "hoy-almuerzo")).toHaveLength(320);
    const serie = selectores.serieHoraria(e, "hoy-almuerzo");
    expect(serie[0].intervalo).toBe("07:00");
    expect(serie.reduce((s, t) => s + t.reservas, 0)).toBe(410);
    expect(serie.reduce((s, t) => s + t.entregas, 0)).toBe(120);
    expect(selectores.reservaDe(e, "hoy-almuerzo", CARNET_DEMO)?.estado).toBe("CONFIRMADA");
  });

  it("constantes y textos", () => {
    expect(UMBRAL_POCAS).toBe(20);
    expect(formatearHora(12 * 60 + 5)).toBe("12:05");
    expect(MENSAJES.SIN_CUPO).toBe("Ya no quedan raciones para este servicio");
    expect(MENSAJES.SIN_RESERVA).toBe("Sin reserva: ofrecer atención convencional");
    expect(MENSAJES.RESERVA_NO_VIGENTE).toBe("Esta reserva fue cancelada o venció");
    expect(MENSAJES.CODIGO_NO_VALIDO).toBe("Código no válido");
    expect(MENSAJES.YA_ENTREGADA).toBe("Ración ya entregada");
    expect(Object.keys(MENSAJES)).toHaveLength(15);
  });

  it("P1: aviso de raciones liberadas y su cierre", () => {
    expect(acciones.avisarRacionesLiberadas("hoy-almuerzo").ok).toBe(true);
    expect(almacen.getState().avisoLiberadas?.servicioId).toBe("hoy-almuerzo");
    acciones.cerrarAvisoLiberadas();
    expect(almacen.getState().avisoLiberadas).toBeNull();
  });
});
