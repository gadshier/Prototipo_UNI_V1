import {
  PERIODO_SENAL_S,
  UMBRAL_SIN_SENAL_S,
  VELOCIDAD_BUS_MPS,
} from "./constantes";
import { distanciaParaderoEnSentido } from "./geometria";
import type {
  Bus,
  EstadoBurra,
  EstadoMostrado,
  Indicadores,
  Paradero,
  ProximoBus,
  Ruta,
  Sentido,
} from "./tipos";

/** Indica si un bus superó el umbral sin transmitir señal (salvo fuera de servicio). */
export function sinSenal(bus: Bus, reloj: number): boolean {
  if (bus.estado === "FUERA_DE_SERVICIO") return false;
  return reloj - bus.ultimaSenal > UMBRAL_SIN_SENAL_S;
}

/** Una ruta está cancelada mientras tenga una incidencia CANCELACION no resuelta. */
export function rutaCancelada(estado: EstadoBurra, rutaId: string): boolean {
  return estado.incidencias.some(
    (inc) =>
      inc.rutaId === rutaId &&
      inc.tipo === "CANCELACION" &&
      inc.estado !== "RESUELTA",
  );
}

/** Estado mostrado en pantalla según prioridad de negocio (§3.5). */
export function estadoMostrado(bus: Bus, estado: EstadoBurra): EstadoMostrado {
  if (bus.estado === "AVERIADO") return "AVERIADO";
  if (sinSenal(bus, estado.reloj)) return "SIN_SENAL";
  if (bus.retrasoRestante > 0) return "RETRASADO";
  return bus.estado;
}

/**
 * Avanza la simulación `s` segundos de demostración de forma pura y determinista.
 * Cumple `avanzar(e, a + b) === avanzar(avanzar(e, a), b)`.
 */
export function avanzar(
  estado: EstadoBurra,
  s: number,
  rutas: Ruta[],
): EstadoBurra {
  if (s <= 0) return estado;

  const relojNuevo = estado.reloj + s;
  const longitudesPorRuta = new Map(rutas.map((r) => [r.id, r.longitud]));
  const canceladas = new Set(
    rutas.filter((r) => rutaCancelada(estado, r.id)).map((r) => r.id),
  );
  const senalActual =
    Math.floor(relojNuevo / PERIODO_SENAL_S) * PERIODO_SENAL_S;

  const busesNuevos = estado.buses.map((bus) => {
    // La señal no depende del estado: todo bus que transmite la refresca.
    if (!bus.transmite) return bus;
    const conSenal = { ...bus, ultimaSenal: senalActual };

    // El movimiento sí: solo EN_RUTA y con la ruta operando.
    if (bus.estado !== "EN_RUTA" || canceladas.has(bus.rutaId)) {
      return conSenal;
    }

    const longitud = longitudesPorRuta.get(bus.rutaId);
    if (!longitud || longitud <= 0) return conSenal;

    let retrasoRestante = bus.retrasoRestante;
    let tiempoMovimiento = 0;

    if (retrasoRestante >= s) {
      retrasoRestante -= s;
    } else {
      tiempoMovimiento = s - retrasoRestante;
      retrasoRestante = 0;
    }

    const avance =
      (bus.avance + VELOCIDAD_BUS_MPS * tiempoMovimiento) % longitud;

    return { ...conSenal, avance, retrasoRestante };
  });

  return {
    ...estado,
    reloj: relojNuevo,
    buses: busesNuevos,
  };
}

/** ETA en segundos desde un bus hasta un paradero pendiente, o `null` si ya pasó o no aplica. */
export function etaSegundos(
  bus: Bus,
  ruta: Ruta,
  paradero: Paradero,
  cancelada: boolean,
): number | null {
  if (cancelada || bus.estado !== "EN_RUTA" || !bus.transmite) return null;
  const d = distanciaParaderoEnSentido(ruta, paradero, bus.sentido);
  if (d < bus.avance) return null;
  return (d - bus.avance) / VELOCIDAD_BUS_MPS + bus.retrasoRestante;
}

/** Determina el próximo bus para un paradero y sentido dado (§3.4). */
export function proximoBus(
  estado: EstadoBurra,
  rutaId: string,
  paraderoId: string,
  sentido: Sentido,
  rutas: Ruta[],
): ProximoBus {
  const ruta = rutas.find((r) => r.id === rutaId);
  if (!ruta || rutaCancelada(estado, rutaId)) {
    return { tipo: "SIN_SERVICIO" };
  }

  const paradero = ruta.paraderos.find((p) => p.id === paraderoId);
  if (!paradero) {
    return { tipo: "SIN_SERVICIO" };
  }

  const candidatos = estado.buses.filter(
    (b) =>
      b.rutaId === rutaId &&
      b.sentido === sentido &&
      b.estado === "EN_RUTA" &&
      b.transmite,
  );

  if (candidatos.length === 0) {
    return { tipo: "SIN_SERVICIO" };
  }

  const d = distanciaParaderoEnSentido(ruta, paradero, sentido);
  const pendientes = candidatos.filter((b) => d >= b.avance);

  if (pendientes.length === 0) {
    return { tipo: "YA_PASO" };
  }

  let mejorBus = pendientes[0];
  let menorEta =
    (d - mejorBus.avance) / VELOCIDAD_BUS_MPS + mejorBus.retrasoRestante;

  for (let i = 1; i < pendientes.length; i++) {
    const bus = pendientes[i];
    const eta = (d - bus.avance) / VELOCIDAD_BUS_MPS + bus.retrasoRestante;
    if (eta < menorEta) {
      menorEta = eta;
      mejorBus = bus;
    }
  }

  return {
    tipo: mejorBus.retrasoRestante > 0 ? "RETRASADO" : "EN_CAMINO",
    segundos: menorEta,
    busId: mejorBus.id,
  };
}

/** Lista los paraderos de la ruta del bus en su sentido de marcha con el ETA (o `null` si ya pasó). */
export function etaPorParadero(
  estado: EstadoBurra,
  busId: string,
  rutas: Ruta[],
): { paradero: Paradero; segundos: number | null }[] {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return [];
  const ruta = rutas.find((r) => r.id === bus.rutaId);
  if (!ruta) return [];

  const cancelada = rutaCancelada(estado, ruta.id);
  const paraderosOrdenados =
    bus.sentido === "HACIA_UNI"
      ? ruta.paraderos
      : [...ruta.paraderos].reverse();

  return paraderosOrdenados.map((paradero) => ({
    paradero,
    segundos: etaSegundos(bus, ruta, paradero, cancelada),
  }));
}

/** Formatea un ETA en segundos para mostrar al usuario. */
export function formatearEta(segundos: number): string {
  if (segundos < 60) return "Llegando";
  return `Llega en ${Math.ceil(segundos / 60)} min`;
}

/** Buses disponibles como reemplazo según §3.6. */
export function busesDisponiblesParaReemplazo(estado: EstadoBurra): Bus[] {
  const busesConIncidencia = new Set<string>();
  const busesYaReemplazo = new Set<string>();

  for (const inc of estado.incidencias) {
    if (inc.estado === "RESUELTA") continue;
    if (inc.busId) busesConIncidencia.add(inc.busId);
    if (inc.busReemplazoId) busesYaReemplazo.add(inc.busReemplazoId);
  }

  return estado.buses.filter(
    (b) =>
      (b.estado === "DETENIDO" || b.estado === "FUERA_DE_SERVICIO") &&
      !busesConIncidencia.has(b.id) &&
      !busesYaReemplazo.has(b.id),
  );
}

/** Calcula indicadores operativos derivados del estado actual (§3.7). */
export function indicadores(estado: EstadoBurra, rutas: Ruta[]): Indicadores {
  let enRuta = 0;
  let detenidas = 0;
  let averiadas = 0;
  let sinSenalCount = 0;
  let fueraDeServicio = 0;

  for (const bus of estado.buses) {
    const mostrado = estadoMostrado(bus, estado);
    switch (mostrado) {
      case "EN_RUTA":
      case "RETRASADO":
        enRuta++;
        break;
      case "DETENIDO":
        detenidas++;
        break;
      case "AVERIADO":
        averiadas++;
        break;
      case "SIN_SENAL":
        sinSenalCount++;
        break;
      case "FUERA_DE_SERVICIO":
        fueraDeServicio++;
        break;
    }
  }

  const busesConIncidencia = new Set<string>();
  let incidenciasAbiertas = 0;

  for (const inc of estado.incidencias) {
    if (inc.estado !== "RESUELTA") {
      incidenciasAbiertas++;
      if (inc.busId) busesConIncidencia.add(inc.busId);
    }
  }

  const rutasActivas = rutas.filter(
    (r) =>
      !rutaCancelada(estado, r.id) &&
      estado.buses.some((b) => b.rutaId === r.id && b.estado === "EN_RUTA"),
  ).length;

  return {
    enRuta,
    detenidas,
    averiadas,
    sinSenal: sinSenalCount,
    fueraDeServicio,
    conIncidencia: busesConIncidencia.size,
    incidenciasAbiertas,
    rutasActivas,
    viajesDelDia: estado.viajesBase + estado.viajesIniciados,
  };
}
