import { crearEvento, fallo, nombreRutaDe } from "./comun";
import { UMBRAL_SIN_SENAL_S } from "./constantes";
import { rutaCancelada } from "./simulador";
import type {
  Aviso,
  EstadoBurra,
  Incidencia,
  Resultado,
  Ruta,
} from "./tipos";

export function aplicarReportarFalla(
  estado: EstadoBurra,
  busId: string,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; incidencia: Incidencia; aviso: Aviso }> {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");
  if (bus.estado === "AVERIADO") return fallo("BUS_AVERIADO");
  if (!bus.viajeIniciado) return fallo("SIN_VIAJE");

  const rutaNombre = nombreRutaDe(rutas, bus.rutaId);
  const incId = `inc-${estado.siguienteId}`;
  const aviId = `avi-${estado.siguienteId + 1}`;

  const incidencia: Incidencia = {
    id: incId,
    rutaId: bus.rutaId,
    busId: bus.id,
    tipo: "AVERIA",
    estado: "ABIERTA",
    prioridad: "URGENTE",
    descripcion: `Falla mecánica reportada en Unidad ${bus.numeroUnidad} (${rutaNombre}).`,
    creadaEn: estado.reloj,
  };

  const aviso: Aviso = {
    id: aviId,
    titulo: `Falla en Unidad ${bus.numeroUnidad}`,
    texto: `La Unidad ${bus.numeroUnidad} de la ruta ${rutaNombre} quedó fuera de circulación por una falla reportada.`,
    rutaId: bus.rutaId,
    prioridad: "URGENTE",
    hora: estado.reloj,
    incidenciaId: incId,
    leido: false,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Reportar falla",
    `Unidad ${bus.numeroUnidad} (${rutaNombre}) reportada como averiada.`,
  );

  return {
    ok: true,
    incidencia,
    aviso,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id ? { ...b, estado: "AVERIADO" } : b,
      ),
      incidencias: [incidencia, ...estado.incidencias],
      avisos: [aviso, ...estado.avisos],
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 2,
    },
  };
}

/**
 * Suma un retraso a una unidad en ruta. `minutos` ≤ 0 (o no numérico) se acota a 1:
 * la firma pública exige devolver una incidencia y así nunca queda un retraso negativo.
 */
export function aplicarSimularRetraso(
  estado: EstadoBurra,
  busId: string,
  minutosPedidos: number,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; incidencia: Incidencia }> {
  const minutos = minutosPedidos > 0 ? minutosPedidos : 1;
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");
  if (bus.estado !== "EN_RUTA") return fallo("SIN_VIAJE");

  const rutaNombre = nombreRutaDe(rutas, bus.rutaId);
  const incId = `inc-${estado.siguienteId}`;
  const aviId = `avi-${estado.siguienteId + 1}`;

  const incidencia: Incidencia = {
    id: incId,
    rutaId: bus.rutaId,
    busId: bus.id,
    tipo: "RETRASO",
    estado: "ABIERTA",
    prioridad: "NORMAL",
    descripcion: `Retraso simulado de ${minutos} min en Unidad ${bus.numeroUnidad} (${rutaNombre}).`,
    creadaEn: estado.reloj,
  };

  const aviso: Aviso = {
    id: aviId,
    titulo: `Retraso en Unidad ${bus.numeroUnidad}`,
    texto: `La Unidad ${bus.numeroUnidad} (${rutaNombre}) presenta un retraso estimado de ${minutos} min (simulación).`,
    rutaId: bus.rutaId,
    prioridad: "ADVERTENCIA",
    hora: estado.reloj,
    incidenciaId: incId,
    leido: false,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Simular retraso",
    `Retraso de ${minutos} min asignado a Unidad ${bus.numeroUnidad}.`,
  );

  return {
    ok: true,
    incidencia,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? { ...b, retrasoRestante: b.retrasoRestante + minutos * 60 }
          : b,
      ),
      incidencias: [incidencia, ...estado.incidencias],
      avisos: [aviso, ...estado.avisos],
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 2,
    },
  };
}

export function aplicarSimularDesvio(
  estado: EstadoBurra,
  rutaId: string,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; incidencia: Incidencia }> {
  const ruta = rutas.find((r) => r.id === rutaId);
  if (!ruta) return fallo("NO_EXISTE");

  const incId = `inc-${estado.siguienteId}`;
  const aviId = `avi-${estado.siguienteId + 1}`;

  const incidencia: Incidencia = {
    id: incId,
    rutaId: ruta.id,
    tipo: "DESVIO",
    estado: "ABIERTA",
    prioridad: "NORMAL",
    descripcion: `Desvío temporal reportado en la ruta ${ruta.nombre}.`,
    creadaEn: estado.reloj,
  };

  const aviso: Aviso = {
    id: aviId,
    titulo: `Desvío en ruta ${ruta.nombre}`,
    texto: `Se registra un desvío temporal en la ruta ${ruta.nombre} (simulación; el trazado base se mantiene).`,
    rutaId: ruta.id,
    prioridad: "ADVERTENCIA",
    hora: estado.reloj,
    incidenciaId: incId,
    leido: false,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Simular desvío",
    `Desvío registrado en ruta ${ruta.nombre}.`,
  );

  return {
    ok: true,
    incidencia,
    estado: {
      ...estado,
      incidencias: [incidencia, ...estado.incidencias],
      avisos: [aviso, ...estado.avisos],
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 2,
    },
  };
}

export function aplicarSimularCancelacion(
  estado: EstadoBurra,
  rutaId: string,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; incidencia: Incidencia }> {
  const ruta = rutas.find((r) => r.id === rutaId);
  if (!ruta) return fallo("NO_EXISTE");
  if (rutaCancelada(estado, ruta.id)) return fallo("TRANSICION_NO_PERMITIDA");

  const incId = `inc-${estado.siguienteId}`;
  const aviId = `avi-${estado.siguienteId + 1}`;

  const incidencia: Incidencia = {
    id: incId,
    rutaId: ruta.id,
    tipo: "CANCELACION",
    estado: "ABIERTA",
    prioridad: "URGENTE",
    descripcion: `Servicio suspendido temporalmente en la ruta ${ruta.nombre}.`,
    creadaEn: estado.reloj,
  };

  const aviso: Aviso = {
    id: aviId,
    titulo: `Ruta ${ruta.nombre} sin servicio`,
    texto: `El servicio de la ruta ${ruta.nombre} ha sido cancelado temporalmente (simulación).`,
    rutaId: ruta.id,
    prioridad: "URGENTE",
    hora: estado.reloj,
    incidenciaId: incId,
    leido: false,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Simular cancelación",
    `Ruta ${ruta.nombre} marcada sin servicio.`,
  );

  return {
    ok: true,
    incidencia,
    estado: {
      ...estado,
      incidencias: [incidencia, ...estado.incidencias],
      avisos: [aviso, ...estado.avisos],
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 2,
    },
  };
}

export function aplicarSimularPerdidaDeSenal(
  estado: EstadoBurra,
  busId: string,
  actor: string,
): Resultado<{ estado: EstadoBurra; transmite: boolean }> {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");

  const nuevoTransmite = !bus.transmite;
  const nuevaUltimaSenal = nuevoTransmite
    ? estado.reloj
    : estado.reloj - (UMBRAL_SIN_SENAL_S + 1);

  const evento = crearEvento(
    estado.reloj,
    actor,
    nuevoTransmite ? "Restablecer señal" : "Simular pérdida de señal",
    nuevoTransmite
      ? `Unidad ${bus.numeroUnidad} volvió a transmitir señal.`
      : `Unidad ${bus.numeroUnidad} quedó sin señal (simulación).`,
  );

  return {
    ok: true,
    transmite: nuevoTransmite,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? { ...b, transmite: nuevoTransmite, ultimaSenal: nuevaUltimaSenal }
          : b,
      ),
      eventos: [evento, ...estado.eventos],
    },
  };
}
