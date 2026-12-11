// Selectores de lectura para la UI. Envuelven las consultas puras del dominio.
//
// Los que devuelven listas u objetos se memorizan por estado + argumentos: con el
// mismo estado devuelven la MISMA referencia. Si no, `useBurra(...)` (Zustand v5 /
// useSyncExternalStore) entraría en un ciclo de renders.
import { RUTAS } from "../datos/rutas";
import { BASE_ESPERA_PARADEROS } from "../datos/semilla";
import { posicionBusEnMapa } from "../dominio/geometria";
import { resumenFlotaMantenimiento } from "../dominio/reglasFlota";
import { resumenParaderosDeRuta } from "../dominio/reglasParaderos";
import {
  busesDisponiblesParaReemplazo,
  estadoMostrado,
  etaPorParadero as etaPorParaderoDominio,
  indicadores as indicadoresDominio,
  proximoBus as proximoBusDominio,
  rutaCancelada as rutaCanceladaDominio,
} from "../dominio/simulador";
import type {
  Aviso,
  AvisoParaderoEstudiante,
  Bus,
  BusEnMapa,
  EstadoBurra,
  Evento,
  Incidencia,
  Indicadores,
  Paradero,
  ProximoBus,
  ResumenFlotaMantenimiento,
  ResumenParaderoConductor,
  Ruta,
  Sentido,
  TurnoConductor,
} from "../dominio/tipos";

function rutaPorId(rutaId: string): Ruta {
  const encontrada = RUTAS.find((r) => r.id === rutaId);
  if (!encontrada) {
    throw new Error(`Ruta desconocida: ${rutaId}`);
  }
  return encontrada;
}

function aBusEnMapa(bus: Bus, estado: EstadoBurra): BusEnMapa {
  const ruta = rutaPorId(bus.rutaId);
  return {
    ...bus,
    posicion: posicionBusEnMapa(ruta, bus),
    estadoMostrado: estadoMostrado(bus, estado),
    segundosDesdeSenal: Math.max(0, estado.reloj - bus.ultimaSenal),
    nombreRuta: ruta.nombre,
  };
}

type Argumento = string | number;

/** Memoriza `calcular` por identidad del estado y por los argumentos (patrón del Comedor). */
function memorizar<A extends Argumento[], R>(
  calcular: (e: EstadoBurra, ...args: A) => R,
) {
  const cache = new WeakMap<EstadoBurra, Map<string, R>>();
  return (e: EstadoBurra, ...args: A): R => {
    let porArgumentos = cache.get(e);
    if (!porArgumentos) {
      porArgumentos = new Map();
      cache.set(e, porArgumentos);
    }
    const clave = args.join("|");
    if (!porArgumentos.has(clave)) {
      porArgumentos.set(clave, calcular(e, ...args));
    }
    return porArgumentos.get(clave) as R;
  };
}

/** Firmas públicas de los selectores de La Burra. */
export type SelectoresBurra = {
  ruta(rutaId: string): Ruta;
  busesDeRuta(e: EstadoBurra, rutaId: string): BusEnMapa[];
  flota(e: EstadoBurra): BusEnMapa[];
  proximoBus(e: EstadoBurra, rutaId: string, paraderoId: string, sentido: Sentido): ProximoBus;
  /** `segundos: null` = el bus ya pasó por ese paradero. */
  etaPorParadero(e: EstadoBurra, busId: string): { paradero: Paradero; segundos: number | null }[];
  rutaCancelada(e: EstadoBurra, rutaId: string): boolean;
  /** Incluye los de 'TODAS'; más recientes primero. */
  avisosDeRuta(e: EstadoBurra, rutaId: string): Aviso[];
  incidencias(e: EstadoBurra, filtro: "ABIERTAS" | "CERRADAS" | "TODAS"): Incidencia[];
  busesDisponiblesParaReemplazo(e: EstadoBurra): Bus[];
  indicadores(e: EstadoBurra): Indicadores;
  historial(e: EstadoBurra, n: number): Evento[];
  /** 'HH:mm:ss' */
  horaReloj(e: EstadoBurra): string;
  turnoConductor(e: EstadoBurra): TurnoConductor;
  avisoParadero(e: EstadoBurra): AvisoParaderoEstudiante | null;
  paraderosConAvisos(e: EstadoBurra, rutaId: string): ResumenParaderoConductor[];
  flotaMantenimiento(e: EstadoBurra): ResumenFlotaMantenimiento;
};

function dosDigitos(n: number): string {
  return String(Math.floor(n)).padStart(2, "0");
}

export const selectores: SelectoresBurra = {
  ruta(rutaId: string): Ruta {
    return rutaPorId(rutaId);
  },

  busesDeRuta: memorizar((e: EstadoBurra, rutaId: string): BusEnMapa[] =>
    // Reutiliza los objetos de `flota` para que la identidad sea estable.
    selectores.flota(e).filter((b) => b.rutaId === rutaId),
  ),

  flota: memorizar((e: EstadoBurra): BusEnMapa[] =>
    e.buses.map((b) => aBusEnMapa(b, e)),
  ),

  proximoBus: memorizar(
    (
      e: EstadoBurra,
      rutaId: string,
      paraderoId: string,
      sentido: Sentido,
    ): ProximoBus => proximoBusDominio(e, rutaId, paraderoId, sentido, RUTAS),
  ),

  etaPorParadero: memorizar(
    (
      e: EstadoBurra,
      busId: string,
    ): { paradero: Paradero; segundos: number | null }[] =>
      etaPorParaderoDominio(e, busId, RUTAS),
  ),

  rutaCancelada(e: EstadoBurra, rutaId: string): boolean {
    return rutaCanceladaDominio(e, rutaId);
  },

  avisosDeRuta: memorizar((e: EstadoBurra, rutaId: string): Aviso[] =>
    e.avisos.filter((a) => a.rutaId === rutaId || a.rutaId === "TODAS"),
  ),

  incidencias: memorizar(
    (
      e: EstadoBurra,
      filtro: "ABIERTAS" | "CERRADAS" | "TODAS",
    ): Incidencia[] => {
      if (filtro === "ABIERTAS") {
        return e.incidencias.filter((i) => i.estado !== "RESUELTA");
      }
      if (filtro === "CERRADAS") {
        return e.incidencias.filter((i) => i.estado === "RESUELTA");
      }
      return e.incidencias;
    },
  ),

  busesDisponiblesParaReemplazo: memorizar(
    (e: EstadoBurra): Bus[] => busesDisponiblesParaReemplazo(e),
  ),

  indicadores: memorizar(
    (e: EstadoBurra): Indicadores => indicadoresDominio(e, RUTAS),
  ),

  historial: memorizar((e: EstadoBurra, n: number): Evento[] =>
    e.eventos.slice(0, Math.max(0, n)),
  ),

  horaReloj(e: EstadoBurra): string {
    const totalDia = ((Math.floor(e.reloj) % 86400) + 86400) % 86400;
    const horas = Math.floor(totalDia / 3600);
    const minutos = Math.floor((totalDia % 3600) / 60);
    const segundos = totalDia % 60;
    return `${dosDigitos(horas)}:${dosDigitos(minutos)}:${dosDigitos(segundos)}`;
  },

  turnoConductor(e: EstadoBurra): TurnoConductor {
    return e.turnoConductor;
  },

  avisoParadero(e: EstadoBurra): AvisoParaderoEstudiante | null {
    return e.avisoParadero;
  },

  paraderosConAvisos: memorizar(
    (e: EstadoBurra, rutaId: string): ResumenParaderoConductor[] =>
      resumenParaderosDeRuta(e, rutaId, RUTAS, BASE_ESPERA_PARADEROS),
  ),

  flotaMantenimiento: memorizar((e: EstadoBurra): ResumenFlotaMantenimiento =>
    resumenFlotaMantenimiento(e, RUTAS),
  ),
};
