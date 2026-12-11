import { crearEvento, fallo, nombreRutaDe } from "./comun";
import { ITEMS_CHEQUEO_BASE } from "./constantes";
import type {
  EstadoBurra,
  EstadoItemChequeo,
  Incidencia,
  ItemChequeo,
  RegistroMantenimientoBus,
  Resultado,
  ResultadoChequeoFlota,
  ResumenCierreTurno,
  Ruta,
  Sentido,
} from "./tipos";

/** Crea una lista de chequeo nueva con el estado indicado (por defecto PENDIENTE). */
export function crearChequeoInicial(
  estadoInicial: EstadoItemChequeo = "PENDIENTE",
): ItemChequeo[] {
  return ITEMS_CHEQUEO_BASE.map((item) => ({
    id: item.id,
    etiqueta: item.etiqueta,
    critico: item.critico,
    estado: estadoInicial,
    nota: "",
  }));
}

export type EvaluacionChequeo = {
  completo: boolean;
  bloqueada: boolean;
  criticosObservados: ItemChequeo[];
  observados: ItemChequeo[];
  resultado: ResultadoChequeoFlota;
  resumenNota: string;
};

/** Evalúa la lista de chequeo previa al viaje; un ítem crítico observado bloquea la unidad. */
export function evaluarChequeo(items: readonly ItemChequeo[]): EvaluacionChequeo {
  const completo =
    items.length > 0 && items.every((item) => item.estado !== "PENDIENTE");
  const observados = items.filter((item) => item.estado === "OBSERVADO");
  const criticosObservados = observados.filter((item) => item.critico);
  const bloqueada = criticosObservados.length > 0;
  const resultado: ResultadoChequeoFlota = bloqueada
    ? "BLOQUEADA"
    : observados.length > 0
      ? "CON_OBSERVACIONES"
      : "OK";
  const resumenNota = observados
    .map((item) => {
      const nota = item.nota.trim();
      return nota ? `${item.etiqueta}: ${nota}` : item.etiqueta;
    })
    .join(" · ");
  return {
    completo,
    bloqueada,
    criticosObservados,
    observados,
    resultado,
    resumenNota,
  };
}

function redondear1(valor: number): number {
  return Math.round(valor * 10) / 10;
}

function actualizarMantenimiento(
  lista: RegistroMantenimientoBus[],
  busId: string,
  cambios: Partial<RegistroMantenimientoBus>,
): RegistroMantenimientoBus[] {
  return lista.map((r) => (r.busId === busId ? { ...r, ...cambios } : r));
}

export type DatosCerrarTurno = {
  horometroFinal: number;
  combustibleFinal: number;
  novedades: string;
};

/** Cierra el turno activo del conductor, actualiza horómetro y guarda el resumen. */
export function aplicarCerrarTurno(
  estado: EstadoBurra,
  datos: DatosCerrarTurno,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; resumen: ResumenCierreTurno }> {
  const turno = estado.turnoConductor;
  if (turno.estado !== "INICIADO") return fallo("TRANSICION_NO_PERMITIDA");

  const bus = estado.buses.find((b) => b.id === turno.busId);
  if (!bus) return fallo("NO_EXISTE");

  if (
    !Number.isFinite(datos.horometroFinal) ||
    datos.horometroFinal < turno.horometroInicial
  ) {
    return {
      ok: false,
      motivo: "DATO_INVALIDO",
      mensaje: `El horómetro final debe ser mayor o igual a ${turno.horometroInicial} h.`,
    };
  }

  if (
    !Number.isFinite(datos.combustibleFinal) ||
    datos.combustibleFinal < 0 ||
    datos.combustibleFinal > 100
  ) {
    return {
      ok: false,
      motivo: "DATO_INVALIDO",
      mensaje: "Selecciona un nivel de combustible válido.",
    };
  }

  const horometroFinal = redondear1(datos.horometroFinal);
  const horasRecorridas = redondear1(horometroFinal - turno.horometroInicial);
  const novedades = datos.novedades.trim();

  const resumen: ResumenCierreTurno = {
    busId: bus.id,
    numeroUnidad: bus.numeroUnidad,
    rutaId: turno.rutaId,
    sentido: turno.sentido,
    horometroInicial: turno.horometroInicial,
    horometroFinal,
    horasRecorridas,
    combustibleInicial: turno.combustibleInicial,
    combustibleFinal: Math.round(datos.combustibleFinal),
    novedades,
    horaCierre: estado.reloj,
  };

  const rutaNombre = nombreRutaDe(rutas, turno.rutaId);
  const evento = crearEvento(
    estado.reloj,
    actor,
    "Cerrar turno",
    `Unidad ${bus.numeroUnidad} (${rutaNombre}) cerró turno con horómetro ${horometroFinal} h (${horasRecorridas} h recorridas).`,
  );

  return {
    ok: true,
    resumen,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? {
              ...b,
              estado: b.estado === "AVERIADO" ? "AVERIADO" : "DETENIDO",
              viajeIniciado: false,
              retrasoRestante: 0,
            }
          : b,
      ),
      turnoConductor: {
        ...turno,
        estado: "CERRADO",
        ultimoCierre: resumen,
      },
      mantenimientoFlota: actualizarMantenimiento(estado.mantenimientoFlota, bus.id, {
        horometro: horometroFinal,
      }),
      eventos: [evento, ...estado.eventos],
    },
  };
}

export type DatosIniciarTurno = {
  busId: string;
  rutaId: string;
  sentido: Sentido;
  horometroInicial: number;
  combustibleInicial: number;
  chequeo: ItemChequeo[];
};

/** Inicia un nuevo turno tras validar unidad, horómetro, combustible y lista de chequeo. */
export function aplicarIniciarTurno(
  estado: EstadoBurra,
  datos: DatosIniciarTurno,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra }> {
  const bus = estado.buses.find((b) => b.id === datos.busId);
  const ruta = rutas.find((r) => r.id === datos.rutaId);
  if (!bus || !ruta) return fallo("NO_EXISTE");
  if (bus.estado === "AVERIADO") return fallo("BUS_AVERIADO");

  const registroFlota = estado.mantenimientoFlota.find((r) => r.busId === bus.id);
  const horometroMinimo = registroFlota?.horometro ?? 0;

  if (
    !Number.isFinite(datos.horometroInicial) ||
    datos.horometroInicial < horometroMinimo
  ) {
    return {
      ok: false,
      motivo: "DATO_INVALIDO",
      mensaje: `El horómetro inicial no puede ser menor al último registrado (${horometroMinimo} h).`,
    };
  }

  if (
    !Number.isFinite(datos.combustibleInicial) ||
    datos.combustibleInicial < 0 ||
    datos.combustibleInicial > 100
  ) {
    return {
      ok: false,
      motivo: "DATO_INVALIDO",
      mensaje: "Selecciona un nivel de combustible válido.",
    };
  }

  const evalChequeo = evaluarChequeo(datos.chequeo);
  if (!evalChequeo.completo) {
    return {
      ok: false,
      motivo: "DATO_INVALIDO",
      mensaje: "Marca cada ítem de la lista de chequeo antes de iniciar el turno.",
    };
  }

  if (evalChequeo.bloqueada) {
    return fallo("UNIDAD_BLOQUEADA");
  }

  const horometroInicial = redondear1(datos.horometroInicial);
  const chequeoLimpio = datos.chequeo.map((item) => ({
    ...item,
    nota: item.nota.trim(),
  }));

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Iniciar turno",
    `Unidad ${bus.numeroUnidad} inició turno en ${ruta.nombre} (horómetro ${horometroInicial} h, chequeo ${evalChequeo.resultado === "OK" ? "OK" : "con observaciones"}).`,
  );

  return {
    ok: true,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? {
              ...b,
              rutaId: ruta.id,
              sentido: datos.sentido,
              estado: "EN_RUTA",
              avance: 0,
              retrasoRestante: 0,
              viajeIniciado: true,
              transmite: true,
              ultimaSenal: estado.reloj,
            }
          : b,
      ),
      viajesIniciados: estado.viajesIniciados + 1,
      turnoConductor: {
        estado: "INICIADO",
        busId: bus.id,
        rutaId: ruta.id,
        sentido: datos.sentido,
        horometroInicial,
        combustibleInicial: Math.round(datos.combustibleInicial),
        horaInicio: estado.reloj,
        chequeo: chequeoLimpio,
        ultimoCierre: null,
      },
      mantenimientoFlota: actualizarMantenimiento(estado.mantenimientoFlota, bus.id, {
        horometro: horometroInicial,
        ultimoChequeo: evalChequeo.resultado,
        chequeoObservaciones: evalChequeo.observados.length,
        chequeoNota: evalChequeo.resumenNota,
        horaChequeo: estado.reloj,
      }),
      eventos: [evento, ...estado.eventos],
    },
  };
}

/**
 * Registra el bloqueo de una unidad por un ítem crítico observado en el chequeo,
 * deja el turno cerrado, actualiza Flota y mantenimiento y crea una incidencia para Transporte.
 */
export function aplicarBloquearUnidadChequeo(
  estado: EstadoBurra,
  busId: string,
  chequeo: ItemChequeo[],
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; incidencia: Incidencia }> {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");

  const evalChequeo = evaluarChequeo(chequeo);
  if (!evalChequeo.bloqueada) {
    return {
      ok: false,
      motivo: "DATO_INVALIDO",
      mensaje: "Solo se bloquea la unidad cuando hay un ítem crítico observado.",
    };
  }

  const rutaNombre = nombreRutaDe(rutas, bus.rutaId);
  const incId = `inc-${estado.siguienteId}`;
  const detalleCriticos = evalChequeo.criticosObservados
    .map((item) => {
      const nota = item.nota.trim();
      return nota ? `${item.etiqueta} (${nota})` : item.etiqueta;
    })
    .join("; ");

  const incidencia: Incidencia = {
    id: incId,
    rutaId: bus.rutaId,
    busId: bus.id,
    tipo: "AVERIA",
    estado: "ABIERTA",
    prioridad: "URGENTE",
    descripcion: `Unidad ${bus.numeroUnidad} bloqueada en chequeo previo al viaje: ${detalleCriticos}.`,
    creadaEn: estado.reloj,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Unidad bloqueada en chequeo",
    `Unidad ${bus.numeroUnidad} (${rutaNombre}) bloqueada por ítem crítico: ${detalleCriticos}.`,
  );

  return {
    ok: true,
    incidencia,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? { ...b, estado: "AVERIADO", viajeIniciado: false, retrasoRestante: 0 }
          : b,
      ),
      incidencias: [incidencia, ...estado.incidencias],
      mantenimientoFlota: actualizarMantenimiento(estado.mantenimientoFlota, bus.id, {
        ultimoChequeo: "BLOQUEADA",
        chequeoObservaciones: evalChequeo.observados.length,
        chequeoNota: evalChequeo.resumenNota,
        horaChequeo: estado.reloj,
      }),
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 1,
    },
  };
}
