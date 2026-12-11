import { describe, expect, it } from "vitest";
import {
  aceptarOfertaDeEspera,
  ajustarCapacidad,
  avisarRacionesLiberadas,
  cerrarAvisoLiberadas,
  comprobarInvariantes,
  contadores,
  editarTurno,
  lineaDeTiempo,
  MAX_CAPACIDAD_SERVICIO,
  MAX_CAPACIDAD_TURNO,
  nombreDe,
  reservasConfirmadas,
  simularAltaDemanda,
  simularDosALaVez,
  simularVencimiento,
  validarEntrega,
} from "@/comedor/dominio";
import { crearSemilla } from "@/comedor/datos";
import { ALMUERZO, conDisponibles, exito, rechazo } from "./ayudas";

describe("P1", () => {
  it("19. ajuste de capacidad: motivo obligatorio y no por debajo de lo comprometido", () => {
    const e0 = crearSemilla();
    rechazo(ajustarCapacidad(e0, { servicioId: ALMUERZO, cantidad: 10, motivo: "   " }), "MOTIVO_VACIO");
    rechazo(ajustarCapacidad(e0, { servicioId: ALMUERZO, cantidad: -61, motivo: "Falta insumo" }), "BAJO_LO_COMPROMETIDO");
    rechazo(ajustarCapacidad(e0, { servicioId: "no-hay", cantidad: 1, motivo: "x" }), "NO_EXISTE");
    const { estado } = exito(ajustarCapacidad(e0, { servicioId: ALMUERZO, cantidad: -60, motivo: " Falta insumo " }, "Administrador"));
    expect(contadores(estado, ALMUERZO).capacidad).toBe(440);
    expect(contadores(estado, ALMUERZO).disponibles).toBe(0);
    expect(estado.ajustes[estado.ajustes.length - 1]).toMatchObject({ cantidad: -60, motivo: "Falta insumo", actor: "Administrador" });
    expect(estado.reloj).toBe(e0.reloj + 1);
  });

  it("20. aceptar oferta de espera: crea la reserva, marca ACEPTADA y enlaza la vencida más reciente", () => {
    const e0 = crearSemilla();
    const v1 = exito(simularVencimiento(e0, { servicioId: ALMUERZO })).estado;
    const v2 = exito(simularVencimiento(v1, { servicioId: ALMUERZO }));
    const primero = e0.espera[0].beneficiario;
    const { estado, datos } = exito(aceptarOfertaDeEspera(v2.estado, { servicioId: ALMUERZO }, "Administrador"));
    expect(datos.reserva.beneficiario).toBe(primero);
    expect(datos.reserva.modalidad).toBe("COMEDOR");
    expect(datos.reserva.turnoId).toBe("hoy-almuerzo-t1"); // la vencida liberó un sitio del turno 12:00
    expect(datos.reserva.reasignadaDe).toBe(v2.datos.reserva.codigo);
    expect(estado.espera.find((x) => x.beneficiario === primero)?.estado).toBe("ACEPTADA");
    expect(estado.reloj).toBe(v2.estado.reloj + 1);
    expect(comprobarInvariantes(estado)).toEqual([]);

    // La siguiente se enlaza con la otra vencida, aún libre.
    const segunda = exito(aceptarOfertaDeEspera(estado, { servicioId: ALMUERZO }));
    const vencidas = new Set([v2.datos.reserva.codigo, segunda.datos.reserva.reasignadaDe]);
    expect(vencidas.size).toBe(2);

    // Historia de la ración: reservada (semilla, sin evento) → vencida → reasignada → entregada.
    const entregada = exito(validarEntrega(segunda.estado, { texto: datos.reserva.codigo, servicioId: ALMUERZO })).estado;
    const historia = lineaDeTiempo(entregada, v2.datos.reserva.codigo).map((ev) => ev.tipo);
    expect(historia).toEqual(["RESERVA_VENCIDA", "OFERTA_ACEPTADA", "ENTREGA_DIGITAL"]);

    // Sin nadie esperando → ESPERA_VACIA.
    let e = segunda.estado;
    e = exito(aceptarOfertaDeEspera(e, { servicioId: ALMUERZO })).estado;
    rechazo(aceptarOfertaDeEspera(e, { servicioId: ALMUERZO }), "ESPERA_VACIA");
    // Con lista pero sin raciones → los rechazos de reservar.
    rechazo(aceptarOfertaDeEspera(conDisponibles(e0, 0), { servicioId: ALMUERZO }), "SIN_CUPO");
  });

  it("21. editar turno: horas incoherentes y capacidad menor que la ocupación se rechazan", () => {
    const e0 = crearSemilla();
    rechazo(editarTurno(e0, { turnoId: "hoy-almuerzo-t2", inicio: 780, fin: 780, capacidad: 130 }), "HORAS_INCOHERENTES");
    rechazo(editarTurno(e0, { turnoId: "hoy-almuerzo-t2", inicio: 750, fin: 780, capacidad: 109 }), "BAJO_LO_COMPROMETIDO");
    rechazo(editarTurno(e0, { turnoId: "no-hay", inicio: 750, fin: 780, capacidad: 10 }), "NO_EXISTE");
    const { estado } = exito(editarTurno(e0, { turnoId: "hoy-almuerzo-t2", inicio: 750, fin: 785, capacidad: 110 }));
    const turno = estado.servicios.find((s) => s.id === ALMUERZO)!.turnos[1];
    expect(turno).toEqual({ id: "hoy-almuerzo-t2", inicio: 750, fin: 785, capacidad: 110 });
    expect(comprobarInvariantes(estado)).toEqual([]);
  });

  it("ajuste positivo: no deja más raciones disponibles que sitios libres en los turnos (las simulaciones siguen)", () => {
    const e0 = crearSemilla(); // almuerzo: 60 disponibles y 90 sitios libres en turnos → margen de 30
    const r = ajustarCapacidad(e0, { servicioId: ALMUERZO, cantidad: 31, motivo: "Lote extra" });
    rechazo(r, "BAJO_LO_COMPROMETIDO");
    if (!r.resultado.ok) expect(r.resultado.mensaje).toMatch(/turno/i);
    const { estado } = exito(ajustarCapacidad(e0, { servicioId: ALMUERZO, cantidad: 30, motivo: "Lote extra" }));
    expect(contadores(estado, ALMUERZO).disponibles).toBe(90);
    // Con el máximo ajuste, las simulaciones de cierre siguen funcionando.
    const alta = exito(simularAltaDemanda(estado, { servicioId: ALMUERZO }));
    expect(contadores(alta.estado, ALMUERZO).disponibles).toBe(5);
    const dos = exito(simularDosALaVez(alta.estado, { servicioId: ALMUERZO }));
    expect(contadores(dos.estado, ALMUERZO).disponibles).toBe(0);
    expect(comprobarInvariantes(dos.estado)).toEqual([]);
  });

  it("editar turno: ampliar siempre se permite; reducir no deja menos sitios libres que raciones disponibles", () => {
    const e0 = crearSemilla();
    // Estado con déficit (100 disponibles, 90 sitios libres): ampliar un poco ya no se bloquea.
    const conDeficit = conDisponibles(e0, 100);
    exito(editarTurno(conDeficit, { turnoId: "hoy-almuerzo-t2", inicio: 750, fin: 780, capacidad: 130 }));
    // Reducir el turno 13:30 hasta dejar 60 libres en total vale; uno menos, no.
    exito(editarTurno(e0, { turnoId: "hoy-almuerzo-t4", inicio: 810, fin: 840, capacidad: 95 }));
    rechazo(editarTurno(e0, { turnoId: "hoy-almuerzo-t4", inicio: 810, fin: 840, capacidad: 94 }), "BAJO_LO_COMPROMETIDO");
  });

  it("editar turno: la bitácora muestra el horario, no el identificador interno", () => {
    const { estado } = exito(editarTurno(crearSemilla(), { turnoId: "hoy-almuerzo-t2", inicio: 750, fin: 785, capacidad: 130 }));
    const detalle = estado.eventos[estado.eventos.length - 1].detalle;
    expect(detalle).not.toMatch(/hoy-almuerzo/);
    expect(detalle).toContain("12:30");
    expect(detalle).toContain("13:05");
    expect(detalle).toContain("130");
  });

  it("topes: capacidad de turno y del servicio con máximo, solo enteros", () => {
    const e0 = crearSemilla();
    const t2 = { turnoId: "hoy-almuerzo-t2", inicio: 750, fin: 780 };
    for (const capacidad of [100000, MAX_CAPACIDAD_TURNO + 1, 120.5, Number.NaN]) {
      const r = editarTurno(e0, { ...t2, capacidad });
      expect(r.resultado.ok).toBe(false);
      expect(r.estado).toBe(e0);
    }
    const r = editarTurno(e0, { ...t2, capacidad: 100000 });
    if (!r.resultado.ok) expect(r.resultado.mensaje).toContain(String(MAX_CAPACIDAD_TURNO));
    exito(editarTurno(e0, { ...t2, capacidad: MAX_CAPACIDAD_TURNO }));

    // Ajuste: entero y sin pasar la capacidad máxima del servicio (aunque haya sitio en los turnos).
    let e = e0;
    for (const t of crearSemilla().servicios.find((s) => s.id === ALMUERZO)!.turnos) {
      e = exito(editarTurno(e, { turnoId: t.id, inicio: t.inicio, fin: t.fin, capacidad: MAX_CAPACIDAD_TURNO })).estado;
    }
    const tope = MAX_CAPACIDAD_SERVICIO - contadores(e, ALMUERZO).capacidad;
    for (const cantidad of [100000, tope + 1, 2.5, Number.NaN]) {
      const a = ajustarCapacidad(e, { servicioId: ALMUERZO, cantidad, motivo: "Evento" });
      expect(a.resultado.ok).toBe(false);
    }
    const a = ajustarCapacidad(e, { servicioId: ALMUERZO, cantidad: 100000, motivo: "Evento" });
    if (!a.resultado.ok) expect(a.resultado.mensaje).toContain(String(MAX_CAPACIDAD_SERVICIO));
    const lleno = exito(ajustarCapacidad(e, { servicioId: ALMUERZO, cantidad: tope, motivo: "Evento" })).estado;
    expect(contadores(lleno, ALMUERZO).capacidad).toBe(MAX_CAPACIDAD_SERVICIO);

    // Con todo al máximo, las simulaciones responden rápido y cuadran.
    const inicio = performance.now();
    const alta = exito(simularAltaDemanda(lleno, { servicioId: ALMUERZO }));
    const venc = exito(simularVencimiento(alta.estado, { servicioId: ALMUERZO }));
    const dos = exito(simularDosALaVez(venc.estado, { servicioId: ALMUERZO }));
    const ms = performance.now() - inicio;
    expect(contadores(dos.estado, ALMUERZO).disponibles).toBe(0);
    expect(comprobarInvariantes(dos.estado)).toEqual([]);
    // Umbral holgado: con la suite en paralelo (jsdom en 40 hilos) 400 ms fallaba por carga del equipo
    // (500–700 ms medidos), no por lentitud del dominio (en serie pasa holgado). Detecta lo patológico.
    expect(ms).toBeLessThan(1500);
    // Y desde la semilla directa (dos a la vez rellena todo de una vez).
    const t0 = performance.now();
    exito(simularDosALaVez(lleno, { servicioId: ALMUERZO }));
    expect(performance.now() - t0).toBeLessThan(1500);
  });

  it("aviso de raciones liberadas: solo con el servicio abierto y con raciones; se puede cerrar", () => {
    const e0 = crearSemilla();
    rechazo(avisarRacionesLiberadas(e0, { servicioId: "hoy-cena" }), "SERVICIO_NO_ABIERTO");
    rechazo(avisarRacionesLiberadas(e0, { servicioId: "hoy-desayuno" }), "SERVICIO_NO_ABIERTO");
    rechazo(avisarRacionesLiberadas(conDisponibles(e0, 0), { servicioId: ALMUERZO }), "SIN_CUPO");
    const { estado } = exito(avisarRacionesLiberadas(e0, { servicioId: ALMUERZO }));
    expect(estado.avisoLiberadas).toEqual({ servicioId: ALMUERZO, hora: e0.reloj });
    expect(cerrarAvisoLiberadas(estado).avisoLiberadas).toBeNull();
  });

  it("A1-C4: la bitácora de alta demanda usa el singular con una sola reserva nueva", () => {
    const { estado } = exito(simularAltaDemanda(conDisponibles(crearSemilla(), 6), { servicioId: ALMUERZO }));
    expect(estado.eventos[estado.eventos.length - 1].detalle).toBe("Alta demanda simulada: 1 reserva nueva");
  });

  it("A1-C4: reservas confirmadas con índice de nombres: mismos nombres y rápida al máximo", () => {
    let e = crearSemilla();
    for (const t of e.servicios.find((s) => s.id === ALMUERZO)!.turnos)
      e = exito(editarTurno(e, { turnoId: t.id, inicio: t.inicio, fin: t.fin, capacidad: MAX_CAPACIDAD_TURNO })).estado;
    e = exito(ajustarCapacidad(e, { servicioId: ALMUERZO, cantidad: MAX_CAPACIDAD_SERVICIO - 500, motivo: "x" })).estado;
    e = exito(simularAltaDemanda(e, { servicioId: ALMUERZO })).estado;
    const t0 = performance.now();
    const filas = reservasConfirmadas(e, ALMUERZO);
    expect(performance.now() - t0).toBeLessThan(100);
    expect(filas.length).toBeGreaterThan(1500);
    for (const f of filas) expect(f.nombre).toBe(nombreDe(e, f.beneficiario));
  });
});
