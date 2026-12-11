import { useEffect } from "react";
import { volcarPendientes } from "@/compartido/estado";
import { RUTAS } from "../datos/rutas";
import {
  FACTOR_NORMAL,
  FACTOR_RAPIDO,
  TIC_REAL_MS,
} from "../dominio/constantes";
import {
  aplicarAsignarReemplazo,
  aplicarGestionarIncidencia,
  aplicarPublicarAviso,
} from "../dominio/reglasIncidencias";
import {
  aplicarAlternarFavorito,
  aplicarCambiarSentido,
  aplicarCambiarTurno,
  aplicarMarcarAvisoLeido,
  aplicarSeleccionarParadero,
  aplicarSeleccionarRuta,
} from "../dominio/reglasPreferencias";
import {
  aplicarReportarFalla,
  aplicarSimularCancelacion,
  aplicarSimularDesvio,
  aplicarSimularPerdidaDeSenal,
  aplicarSimularRetraso,
} from "../dominio/reglasSimulacion";
import {
  aplicarAvisoParaderoEstudiante,
  aplicarRespuestaRapidaConductor,
} from "../dominio/reglasParaderos";
import {
  aplicarBloquearUnidadChequeo,
  aplicarCerrarTurno,
  aplicarIniciarTurno,
  type DatosCerrarTurno,
  type DatosIniciarTurno,
} from "../dominio/reglasTurno";
import {
  aplicarFinalizarViaje,
  aplicarIniciarViaje,
} from "../dominio/reglasViajes";
import { avanzar } from "../dominio/simulador";
import type {
  Aviso,
  AvisoParaderoEstudiante,
  Incidencia,
  ItemChequeo,
  PrioridadAviso,
  RespuestaRapidaConductor,
  Resultado,
  ResumenCierreTurno,
  Sentido,
  TipoAvisoParadero,
} from "../dominio/tipos";
import { almacen, obtenerActor } from "./almacen";

/** Único temporizador de la simulación; se monta una sola vez en `AccionesBarra`. */
export function useRelojBurra(): void {
  useEffect(() => {
    const id = setInterval(() => {
      acciones.tic();
    }, TIC_REAL_MS);
    return () => clearInterval(id);
  }, []);
}

const accionesBase = {
  seleccionarRuta(rutaId: string): Resultado {
    const res = aplicarSeleccionarRuta(almacen.getState(), rutaId, RUTAS);
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true };
  },

  seleccionarParadero(paraderoId: string): Resultado {
    const res = aplicarSeleccionarParadero(
      almacen.getState(),
      paraderoId,
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true };
  },

  alternarFavorito(): void {
    almacen.setState(aplicarAlternarFavorito(almacen.getState()));
  },

  reproducir(): void {
    almacen.setState({ reproduciendo: true });
  },

  pausar(): void {
    almacen.setState({ reproduciendo: false });
  },

  cambiarFactor(f: "NORMAL" | "RAPIDO"): void {
    almacen.setState({
      factorReloj: f === "RAPIDO" ? FACTOR_RAPIDO : FACTOR_NORMAL,
    });
  },

  tic(): void {
    const actual = almacen.getState();
    if (!actual.reproduciendo) return;
    almacen.setState(avanzar(actual, actual.factorReloj, RUTAS));
  },

  reportarFalla(
    busId: string,
  ): Resultado<{ incidencia: Incidencia; aviso: Aviso }> {
    const res = aplicarReportarFalla(
      almacen.getState(),
      busId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, incidencia: res.incidencia, aviso: res.aviso };
  },

  simularRetraso(
    busId: string,
    minutos: number,
  ): Resultado<{ incidencia: Incidencia }> {
    const res = aplicarSimularRetraso(
      almacen.getState(),
      busId,
      minutos,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, incidencia: res.incidencia };
  },

  simularDesvio(rutaId: string): Resultado<{ incidencia: Incidencia }> {
    const res = aplicarSimularDesvio(
      almacen.getState(),
      rutaId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, incidencia: res.incidencia };
  },

  simularCancelacion(rutaId: string): Resultado<{ incidencia: Incidencia }> {
    const res = aplicarSimularCancelacion(
      almacen.getState(),
      rutaId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, incidencia: res.incidencia };
  },

  simularPerdidaDeSenal(busId: string): Resultado<{ transmite: boolean }> {
    const res = aplicarSimularPerdidaDeSenal(
      almacen.getState(),
      busId,
      obtenerActor(),
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, transmite: res.transmite };
  },

  gestionarIncidencia(
    id: string,
    a: "EN_REVISION" | "RESUELTA",
  ): Resultado {
    const res = aplicarGestionarIncidencia(
      almacen.getState(),
      id,
      a,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true };
  },

  asignarReemplazo(
    incidenciaId: string,
    busId: string,
  ): Resultado<{ aviso: Aviso }> {
    const res = aplicarAsignarReemplazo(
      almacen.getState(),
      incidenciaId,
      busId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, aviso: res.aviso };
  },

  publicarAviso(
    titulo: string,
    texto: string,
    rutaId: string | "TODAS",
    prioridad: PrioridadAviso,
  ): Resultado<{ aviso: Aviso }> {
    const res = aplicarPublicarAviso(
      almacen.getState(),
      titulo,
      texto,
      rutaId,
      prioridad,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, aviso: res.aviso };
  },

  reiniciarDemo(): void {
    almacen.getState().reiniciarDemo();
  },

  iniciarViaje(busId: string): Resultado {
    const res = aplicarIniciarViaje(
      almacen.getState(),
      busId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true };
  },

  finalizarViaje(busId: string): Resultado {
    const res = aplicarFinalizarViaje(
      almacen.getState(),
      busId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true };
  },

  cambiarSentido(s: Sentido): void {
    almacen.setState(aplicarCambiarSentido(almacen.getState(), s));
  },

  cambiarTurno(t: "MANANA" | "NOCHE"): void {
    almacen.setState(aplicarCambiarTurno(almacen.getState(), t));
  },

  marcarAvisoLeido(id: string): void {
    almacen.setState(aplicarMarcarAvisoLeido(almacen.getState(), id));
  },

  cerrarTurno(
    datos: DatosCerrarTurno,
  ): Resultado<{ resumen: ResumenCierreTurno }> {
    const res = aplicarCerrarTurno(
      almacen.getState(),
      datos,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, resumen: res.resumen };
  },

  iniciarTurno(datos: DatosIniciarTurno): Resultado {
    const res = aplicarIniciarTurno(
      almacen.getState(),
      datos,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true };
  },

  bloquearUnidadPorChequeo(
    busId: string,
    chequeo: ItemChequeo[],
  ): Resultado<{ incidencia: Incidencia }> {
    const res = aplicarBloquearUnidadChequeo(
      almacen.getState(),
      busId,
      chequeo,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, incidencia: res.incidencia };
  },

  marcarAvisoParadero(
    rutaId: string,
    paraderoId: string,
    tipo: TipoAvisoParadero | null,
  ): Resultado<{ avisoParadero: AvisoParaderoEstudiante | null }> {
    const res = aplicarAvisoParaderoEstudiante(
      almacen.getState(),
      rutaId,
      paraderoId,
      tipo,
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, avisoParadero: res.avisoParadero };
  },

  enviarRespuestaParadero(
    busId: string,
    respuesta: RespuestaRapidaConductor,
    paraderoId: string | null = null,
  ): Resultado<{ aviso: Aviso }> {
    const res = aplicarRespuestaRapidaConductor(
      almacen.getState(),
      busId,
      respuesta,
      paraderoId,
      obtenerActor(),
      RUTAS,
    );
    if (!res.ok) return res;
    almacen.setState(res.estado);
    return { ok: true, aviso: res.aviso };
  },
};

type Acciones = typeof accionesBase;

/**
 * Las acciones del usuario se guardan al instante en el navegador (un F5 justo
 * después no las pierde). El tic queda fuera: sus escrituras siguen espaciadas.
 */
export const acciones: Acciones = Object.fromEntries(
  Object.entries(accionesBase).map(([nombre, fn]) => [
    nombre,
    nombre === "tic"
      ? fn
      : (...args: unknown[]) => {
          const r = (fn as (...a: unknown[]) => unknown)(...args);
          volcarPendientes();
          return r;
        },
  ]),
) as Acciones;
