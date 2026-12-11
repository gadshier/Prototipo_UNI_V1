import { beforeEach, describe, expect, it } from "vitest";
import {
  RUTAS,
  acciones,
  almacen,
  fijarActor,
  selectores,
} from "./index";
import { UMBRAL_SIN_SENAL_S } from "../dominio/constantes";
import { crearEstadoInicial } from "../datos/semilla";

describe("Casos de uso P0 (§8 pruebas 7b-16)", () => {
  beforeEach(() => {
    localStorage.clear();
    acciones.reiniciarDemo();
    fijarActor("Transporte");
  });

  it("7b. simularPerdidaDeSenal tiene efecto inmediato y una segunda pulsación la restablece", () => {
    const r1 = acciones.simularPerdidaDeSenal("u03");
    expect(r1).toEqual({ ok: true, transmite: false });
    const u03Sin = selectores.flota(almacen.getState()).find((b) => b.id === "u03")!;
    expect(u03Sin.estadoMostrado).toBe("SIN_SENAL");
    expect(u03Sin.segundosDesdeSenal).toBe(UMBRAL_SIN_SENAL_S + 1);

    const r2 = acciones.simularPerdidaDeSenal("u03");
    expect(r2).toEqual({ ok: true, transmite: true });
    const u03Con = selectores.flota(almacen.getState()).find((b) => b.id === "u03")!;
    expect(u03Con.estadoMostrado).toBe("EN_RUTA");
    expect(u03Con.segundosDesdeSenal).toBe(0);
  });

  it("8. reportarFalla marca bus AVERIADO, crea incidencia y aviso URGENTE, evento y rechaza segundo reporte; deja de contar para proximoBus", () => {
    fijarActor("Conductor");
    const res = acciones.reportarFalla("u03");
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.incidencia.tipo).toBe("AVERIA");
    expect(res.incidencia.estado).toBe("ABIERTA");
    expect(res.incidencia.prioridad).toBe("URGENTE");
    expect(res.aviso.prioridad).toBe("URGENTE");
    expect(res.aviso.rutaId).toBe("sjl");

    const estado = almacen.getState();
    const u03 = estado.buses.find((b) => b.id === "u03")!;
    expect(u03.estado).toBe("AVERIADO");
    expect(selectores.avisosDeRuta(estado, "sjl")[0].id).toBe(res.aviso.id);
    expect(selectores.historial(estado, 1)[0].actor).toBe("Conductor");

    const segundo = acciones.reportarFalla("u03");
    expect(segundo.ok).toBe(false);
    if (!segundo.ok) expect(segundo.motivo).toBe("BUS_AVERIADO");

    // u03 averiado deja de contar -> proximoBus pasa a u04
    const prox = selectores.proximoBus(estado, "sjl", "sjl-6", "HACIA_UNI");
    expect(prox.tipo).toBe("EN_CAMINO");
    if (prox.tipo === "EN_CAMINO") {
      expect(prox.busId).toBe("u04");
    }
  });

  it("9. gestionarIncidencia respeta transiciones, devuelve bus a EN_RUTA al resolver avería y rechaza desde RESUELTA", () => {
    const falla = acciones.reportarFalla("u03");
    expect(falla.ok).toBe(true);
    if (!falla.ok) return;

    expect(acciones.gestionarIncidencia(falla.incidencia.id, "EN_REVISION").ok).toBe(true);
    const mismaTrans = acciones.gestionarIncidencia(falla.incidencia.id, "EN_REVISION");
    expect(mismaTrans.ok).toBe(false);
    if (!mismaTrans.ok) expect(mismaTrans.motivo).toBe("TRANSICION_NO_PERMITIDA");

    expect(acciones.gestionarIncidencia(falla.incidencia.id, "RESUELTA").ok).toBe(true);
    const u03 = almacen.getState().buses.find((b) => b.id === "u03")!;
    expect(u03.estado).toBe("EN_RUTA");

    const desdeResuelta = acciones.gestionarIncidencia(falla.incidencia.id, "EN_REVISION");
    expect(desdeResuelta.ok).toBe(false);
    if (!desdeResuelta.ok) expect(desdeResuelta.motivo).toBe("TRANSICION_NO_PERMITIDA");
  });

  it("10. asignarReemplazo guarda bus en incidencia y publica aviso; bus EN_RUTA da BUS_NO_DISPONIBLE", () => {
    const falla = acciones.reportarFalla("u03");
    expect(falla.ok).toBe(true);
    if (!falla.ok) return;

    const rechazado = acciones.asignarReemplazo(falla.incidencia.id, "u01");
    expect(rechazado.ok).toBe(false);
    if (!rechazado.ok) expect(rechazado.motivo).toBe("BUS_NO_DISPONIBLE");

    const ok = acciones.asignarReemplazo(falla.incidencia.id, "u08");
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;

    const inc = almacen.getState().incidencias.find((i) => i.id === falla.incidencia.id)!;
    expect(inc.busReemplazoId).toBe("u08");
    expect(selectores.avisosDeRuta(almacen.getState(), "sjl")[0].id).toBe(ok.aviso.id);
  });

  it("11. publicarAviso aparece en avisosDeRuta correspondiente (y TODAS en todas); vacío da TEXTO_VACIO", () => {
    const vacio = acciones.publicarAviso("   ", "Texto", "sjl", "INFORMATIVA");
    expect(vacio.ok).toBe(false);
    if (!vacio.ok) expect(vacio.motivo).toBe("TEXTO_VACIO");

    const soloSjl = acciones.publicarAviso("Aviso SJL", "Detalle SJL", "sjl", "ADVERTENCIA");
    expect(soloSjl.ok).toBe(true);
    expect(selectores.avisosDeRuta(almacen.getState(), "sjl").some((a) => a.titulo === "Aviso SJL")).toBe(true);
    expect(selectores.avisosDeRuta(almacen.getState(), "ves").some((a) => a.titulo === "Aviso SJL")).toBe(false);

    const paraTodas = acciones.publicarAviso("Aviso Global", "Detalle global", "TODAS", "INFORMATIVA");
    expect(paraTodas.ok).toBe(true);
    for (const r of RUTAS) {
      expect(selectores.avisosDeRuta(almacen.getState(), r.id).some((a) => a.titulo === "Aviso Global")).toBe(true);
    }
  });

  it("12. simularCancelacion -> proximoBus da SIN_SERVICIO y buses no avanzan; al resolver vuelven a avanzar", () => {
    const cancel = acciones.simularCancelacion("sjl");
    expect(cancel.ok).toBe(true);
    if (!cancel.ok) return;

    expect(selectores.rutaCancelada(almacen.getState(), "sjl")).toBe(true);
    expect(selectores.proximoBus(almacen.getState(), "sjl", "sjl-6", "HACIA_UNI")).toEqual({
      tipo: "SIN_SERVICIO",
    });

    const avanceAntes = almacen.getState().buses.find((b) => b.id === "u03")!.avance;
    acciones.tic();
    const avanceDurante = almacen.getState().buses.find((b) => b.id === "u03")!.avance;
    expect(avanceDurante).toBe(avanceAntes);

    expect(acciones.gestionarIncidencia(cancel.incidencia.id, "RESUELTA").ok).toBe(true);
    expect(selectores.rutaCancelada(almacen.getState(), "sjl")).toBe(false);
    acciones.tic();
    const avanceDespues = almacen.getState().buses.find((b) => b.id === "u03")!.avance;
    expect(avanceDespues).toBeGreaterThan(avanceDurante);
  });

  it("13. simularRetraso(bus, m): ETA sube m*60 s, estadoMostrado es RETRASADO y no avanza mientras quede retraso", () => {
    const etaAntes = selectores.proximoBus(almacen.getState(), "sjl", "sjl-6", "HACIA_UNI");
    expect(etaAntes.tipo).toBe("EN_CAMINO");
    if (etaAntes.tipo !== "EN_CAMINO") return;

    const res = acciones.simularRetraso("u03", 2);
    expect(res.ok).toBe(true);

    const estado = almacen.getState();
    const etaDespues = selectores.proximoBus(estado, "sjl", "sjl-6", "HACIA_UNI");
    expect(etaDespues.tipo).toBe("RETRASADO");
    if (etaDespues.tipo === "RETRASADO") {
      expect(etaDespues.segundos).toBe(etaAntes.segundos + 120);
    }

    const u03Mapa = selectores.flota(estado).find((b) => b.id === "u03")!;
    expect(u03Mapa.estadoMostrado).toBe("RETRASADO");

    const avanceAntes = u03Mapa.avance;
    acciones.tic(); // avanza 15 s (< 120 s de retraso)
    expect(almacen.getState().buses.find((b) => b.id === "u03")!.avance).toBe(avanceAntes);
  });

  it("14. cambiar de ruta devuelve solo buses, paraderos y ETA de esa ruta", () => {
    const res = acciones.seleccionarRuta("carabayllo");
    expect(res.ok).toBe(true);
    const estado = almacen.getState();
    expect(estado.preferencias.rutaId).toBe("carabayllo");
    expect(estado.preferencias.paraderoId).toBe("carabayllo-1");

    const buses = selectores.busesDeRuta(estado, "carabayllo");
    expect(buses.every((b) => b.rutaId === "carabayllo")).toBe(true);
    expect(buses.length).toBe(2);

    const etas = selectores.etaPorParadero(estado, "u01");
    expect(etas.every((item) => item.paradero.id.startsWith("carabayllo-"))).toBe(true);
  });

  it("15. indicadores coincide con recuento directo en semilla y tras reportarFalla, simularPerdidaDeSenal y gestionarIncidencia", () => {
    const indInicial = selectores.indicadores(almacen.getState());
    expect(indInicial).toEqual({
      enRuta: 6,
      detenidas: 1,
      averiadas: 0,
      sinSenal: 1,
      fueraDeServicio: 1,
      conIncidencia: 0,
      incidenciasAbiertas: 0,
      rutasActivas: 4,
      viajesDelDia: 14,
    });

    const falla = acciones.reportarFalla("u03");
    expect(falla.ok).toBe(true);
    if (!falla.ok) return;

    expect(selectores.indicadores(almacen.getState())).toMatchObject({
      enRuta: 5,
      averiadas: 1,
      conIncidencia: 1,
      incidenciasAbiertas: 1,
    });

    acciones.simularPerdidaDeSenal("u01");
    expect(selectores.indicadores(almacen.getState())).toMatchObject({
      enRuta: 4,
      averiadas: 1,
      sinSenal: 2,
    });

    acciones.gestionarIncidencia(falla.incidencia.id, "RESUELTA");
    expect(selectores.indicadores(almacen.getState())).toMatchObject({
      enRuta: 5,
      averiadas: 0,
      sinSenal: 2,
      conIncidencia: 0,
      incidenciasAbiertas: 0,
    });
  });

  it("16. reiniciarDemo deja el estado completo idéntico a la semilla y en pausa tic no cambia nada", () => {
    acciones.cambiarFactor("RAPIDO");
    acciones.iniciarViaje("u08");
    acciones.reportarFalla("u03");
    acciones.publicarAviso("Prueba", "Texto", "TODAS", "INFORMATIVA");
    acciones.tic();
    acciones.pausar();
    const enPausa = almacen.getState();
    acciones.tic();
    expect(almacen.getState()).toBe(enPausa);

    acciones.reiniciarDemo();
    const { reiniciarDemo: _funcion, ...reiniciado } = almacen.getState();
    expect(typeof _funcion).toBe("function");
    expect(reiniciado).toEqual(crearEstadoInicial());
  });
});
