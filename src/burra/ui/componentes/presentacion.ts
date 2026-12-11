import {
  RUTAS,
  type Aviso,
  type BusEnMapa,
  type EstadoMostrado,
  type Incidencia,
  type PrioridadAviso,
  type Sentido,
} from "@/burra/aplicacion";
import type { TonoEstado } from "@/compartido/componentes/ChipEstado";

/** Duración real del tic en milisegundos (para la transición lineal del marcador). */
export const DURACION_TIC_MS = 1000;

export const ETIQUETA_ESTADO_BUS: Record<EstadoMostrado, string> = {
  EN_RUTA: "En ruta",
  RETRASADO: "Retrasada",
  AVERIADO: "Averiada",
  SIN_SENAL: "Sin señal",
  DETENIDO: "Detenida",
  FUERA_DE_SERVICIO: "Fuera de servicio",
};

export const TONO_ESTADO_BUS: Record<EstadoMostrado, TonoEstado> = {
  EN_RUTA: "verde",
  RETRASADO: "ambar",
  AVERIADO: "rojo",
  SIN_SENAL: "gris",
  DETENIDO: "gris",
  FUERA_DE_SERVICIO: "gris",
};

export const ETIQUETA_PRIORIDAD_AVISO: Record<PrioridadAviso, string> = {
  INFORMATIVA: "Informativo",
  ADVERTENCIA: "Advertencia",
  URGENTE: "Urgente",
};

export const TONO_PRIORIDAD_AVISO: Record<PrioridadAviso, TonoEstado> = {
  INFORMATIVA: "acento",
  ADVERTENCIA: "ambar",
  URGENTE: "rojo",
};

export const ETIQUETA_ESTADO_INCIDENCIA: Record<Incidencia["estado"], string> = {
  ABIERTA: "Abierta",
  EN_REVISION: "En revisión",
  RESUELTA: "Resuelta",
};

export const TONO_ESTADO_INCIDENCIA: Record<Incidencia["estado"], TonoEstado> = {
  ABIERTA: "rojo",
  EN_REVISION: "ambar",
  RESUELTA: "verde",
};

export const ETIQUETA_TIPO_INCIDENCIA: Record<Incidencia["tipo"], string> = {
  AVERIA: "Avería",
  RETRASO: "Retraso",
  DESVIO: "Desvío",
  CANCELACION: "Cancelación",
};

export const ETIQUETA_SENTIDO: Record<Sentido, string> = {
  HACIA_UNI: "Hacia la UNI",
  RETORNO: "Retorno",
};

function dosDigitos(valor: number): string {
  return String(Math.floor(valor)).padStart(2, "0");
}

/** Convierte segundos de demostración desde 00:00 a «HH:mm». */
export function formatearHoraSimulada(segundos: number): string {
  const totalDia = ((Math.floor(segundos) % 86400) + 86400) % 86400;
  const horas = Math.floor(totalDia / 3600);
  const minutos = Math.floor((totalDia % 3600) / 60);
  return `${dosDigitos(horas)}:${dosDigitos(minutos)}`;
}

/** Convierte segundos de demostración desde 00:00 a «HH:mm:ss». */
export function formatearHoraConSegundos(segundos: number): string {
  const totalDia = ((Math.floor(segundos) % 86400) + 86400) % 86400;
  const horas = Math.floor(totalDia / 3600);
  const minutos = Math.floor((totalDia % 3600) / 60);
  const segs = totalDia % 60;
  return `${dosDigitos(horas)}:${dosDigitos(minutos)}:${dosDigitos(segs)}`;
}

/** Formatea la antigüedad de la última señal en texto comprensible. */
export function formatearUltimaSenal(segundosDesdeSenal: number): string {
  const limpios = Math.max(0, Math.round(segundosDesdeSenal));
  if (limpios < 60) {
    return `hace ${limpios} s (simulado)`;
  }
  const minutos = Math.floor(limpios / 60);
  return `hace ${minutos} min (simulado)`;
}

export function esVelocidadRapida(factorReloj: number): boolean {
  return factorReloj > 15;
}

export function nombreRutaPorId(rutaId: string): string {
  if (rutaId === "TODAS") return "Todas las rutas";
  return RUTAS.find((r) => r.id === rutaId)?.nombre ?? rutaId;
}

export function colorRutaPorId(rutaId: string): string | null {
  return RUTAS.find((r) => r.id === rutaId)?.color ?? null;
}

// Registro ligero en memoria para disparar «Aviso recibido (simulación)» solo con avisos nuevos.
const estadoNotificador = {
  inicializado: false,
  ultimoSiguienteId: 0,
  idsVistos: new Set<string>(),
};

export function registrarAvisosIniciales(avisos: Aviso[], siguienteId: number): void {
  if (estadoNotificador.inicializado) return;
  estadoNotificador.inicializado = true;
  estadoNotificador.ultimoSiguienteId = siguienteId;
  for (const aviso of avisos) {
    estadoNotificador.idsVistos.add(aviso.id);
  }
}

// Avisos nuevos que el estudiante aún no atendió: siguen arriba, bajo la campana,
// hasta que los cierra o abre la lista. Viven fuera del componente para no perderse
// al ir a otra vista y volver (la pantalla se monta de nuevo).
const SIN_PENDIENTES: readonly string[] = [];
let avisosPendientes: readonly string[] = SIN_PENDIENTES;
const oyentesPendientes = new Set<() => void>();

function fijarPendientes(siguientes: readonly string[]): void {
  if (siguientes === avisosPendientes) return;
  avisosPendientes = siguientes.length === 0 ? SIN_PENDIENTES : siguientes;
  for (const oyente of oyentesPendientes) oyente();
}

/** Suscripción para `useSyncExternalStore`. */
export function suscribirAvisosPendientes(oyente: () => void): () => void {
  oyentesPendientes.add(oyente);
  return () => {
    oyentesPendientes.delete(oyente);
  };
}

/** Ids de los avisos nuevos sin atender, del más reciente al más antiguo (referencia estable). */
export function leerAvisosPendientes(): readonly string[] {
  return avisosPendientes;
}

export function agregarAvisosPendientes(avisos: Aviso[]): void {
  const nuevos = avisos.map((a) => a.id).filter((id) => !avisosPendientes.includes(id));
  if (nuevos.length === 0) return;
  fijarPendientes([...nuevos, ...avisosPendientes]);
}

export function atenderAvisoPendiente(id: string): void {
  if (!avisosPendientes.includes(id)) return;
  fijarPendientes(avisosPendientes.filter((x) => x !== id));
}

export function atenderTodosLosAvisos(): void {
  fijarPendientes(SIN_PENDIENTES);
}

// Época de reinicio: sube con cada «Reiniciar demo» (aquí o en otra ventana) para que las
// pantallas cierren la ventana de la unidad y limpien filtros aunque el reloj y el contador
// de ids no hayan cambiado (reinicio antes del primer tic).
let epocaReinicio = 0;
const oyentesReinicio = new Set<() => void>();

export function suscribirReinicios(oyente: () => void): () => void {
  oyentesReinicio.add(oyente);
  return () => {
    oyentesReinicio.delete(oyente);
  };
}

export function leerEpocaReinicio(): number {
  return epocaReinicio;
}

export function reiniciarAvisosVistos(avisos: Aviso[], siguienteId: number): void {
  fijarPendientes(SIN_PENDIENTES);
  epocaReinicio += 1;
  for (const oyente of oyentesReinicio) oyente();
  estadoNotificador.inicializado = true;
  estadoNotificador.ultimoSiguienteId = siguienteId;
  estadoNotificador.idsVistos.clear();
  for (const aviso of avisos) {
    estadoNotificador.idsVistos.add(aviso.id);
  }
}

/**
 * Devuelve los avisos nuevos respecto al registro visto en la sesión.
 * Si `siguienteId` retrocedió (reinicio de demo), reinicia el registro sin disparar avisos.
 */
export function detectarAvisosNuevos(
  avisosRuta: Aviso[],
  todosAvisos: Aviso[],
  siguienteId: number,
): Aviso[] {
  if (!estadoNotificador.inicializado) {
    registrarAvisosIniciales(todosAvisos, siguienteId);
    return [];
  }

  if (siguienteId < estadoNotificador.ultimoSiguienteId) {
    reiniciarAvisosVistos(todosAvisos, siguienteId);
    return [];
  }

  estadoNotificador.ultimoSiguienteId = siguienteId;

  const nuevos: Aviso[] = [];
  for (const aviso of avisosRuta) {
    if (!estadoNotificador.idsVistos.has(aviso.id)) {
      nuevos.push(aviso);
    }
  }

  // Solo cuenta como visto lo de la ruta visible: un aviso nuevo de otra ruta se anuncia
  // cuando el estudiante cambia a esa ruta.
  for (const aviso of avisosRuta) {
    estadoNotificador.idsVistos.add(aviso.id);
  }

  return nuevos;
}

/** Reinicia el notificador a estado virgen (útil en pruebas unitarias). */
export function limpiarEstadoNotificadorParaPruebas(): void {
  estadoNotificador.inicializado = false;
  estadoNotificador.ultimoSiguienteId = 0;
  estadoNotificador.idsVistos.clear();
  fijarPendientes(SIN_PENDIENTES);
}

/**
 * Por qué «Simular retraso» no aplica a esta unidad (null = sí aplica). Solo se
 * retrasa una unidad en ruta, que transmite y cuya ruta tiene servicio; si no,
 * el aviso contradiría lo que muestra la pantalla.
 */
export function motivoNoAplicaRetraso(bus: BusEnMapa, rutaCancelada: boolean): string | null {
  if (rutaCancelada) {
    return `La ruta de la Unidad ${bus.numeroUnidad} está sin servicio: el retraso solo se simula en una ruta activa. Elige otra unidad objetivo.`;
  }
  if (bus.estado === "EN_RUTA" && (bus.estadoMostrado === "EN_RUTA" || bus.estadoMostrado === "RETRASADO")) {
    return null;
  }
  return `La Unidad ${bus.numeroUnidad} figura como «${ETIQUETA_ESTADO_BUS[bus.estadoMostrado]}»: el retraso solo se simula en una unidad en ruta. Elige otra unidad objetivo.`;
}

/**
 * Por qué «Simular pérdida de señal» no aplica (null = sí aplica). Restablecer
 * siempre se puede; quitar la señal no se vería en una unidad fuera de servicio
 * o averiada.
 */
export function motivoNoAplicaSenal(bus: BusEnMapa): string | null {
  if (!bus.transmite) return null;
  if (bus.estadoMostrado === "FUERA_DE_SERVICIO" || bus.estadoMostrado === "AVERIADO") {
    return `La Unidad ${bus.numeroUnidad} no está en servicio, así que no se simula su pérdida de señal. Elige otra unidad objetivo.`;
  }
  return null;
}
