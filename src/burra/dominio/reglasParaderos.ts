import { crearEvento, fallo, nombreRutaDe } from "./comun";
import { RESPUESTAS_RAPIDAS_CONDUCTOR } from "./constantes";
import type {
  Aviso,
  AvisoParaderoEstudiante,
  ConteoParaderoBase,
  EstadoBurra,
  RespuestaRapidaConductor,
  Resultado,
  ResumenParaderoConductor,
  Ruta,
  TipoAvisoParadero,
} from "./tipos";

/**
 * Alterna el aviso de paradero del estudiante («Estoy en el paradero» / «Estoy llegando»).
 * Solo uno puede estar activo a la vez; volver a marcar el mismo lo quita.
 */
export function aplicarAvisoParaderoEstudiante(
  estado: EstadoBurra,
  rutaId: string,
  paraderoId: string,
  tipo: TipoAvisoParadero | null,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; avisoParadero: AvisoParaderoEstudiante | null }> {
  if (tipo === null) {
    return {
      ok: true,
      avisoParadero: null,
      estado: { ...estado, avisoParadero: null },
    };
  }

  const ruta = rutas.find((r) => r.id === rutaId);
  const paradero = ruta?.paraderos.find((p) => p.id === paraderoId);
  if (!ruta || !paradero) return fallo("NO_EXISTE");

  const actual = estado.avisoParadero;
  const esElMismo =
    actual !== null &&
    actual.rutaId === ruta.id &&
    actual.paraderoId === paradero.id &&
    actual.tipo === tipo;

  const siguiente: AvisoParaderoEstudiante | null = esElMismo
    ? null
    : {
        rutaId: ruta.id,
        paraderoId: paradero.id,
        tipo,
        hora: estado.reloj,
      };

  return {
    ok: true,
    avisoParadero: siguiente,
    estado: {
      ...estado,
      avisoParadero: siguiente,
    },
  };
}

/** Construye el resumen por paradero de una ruta sumando los datos de ejemplo y el aviso de sesión. */
export function resumenParaderosDeRuta(
  estado: EstadoBurra,
  rutaId: string,
  rutas: Ruta[],
  conteoBase: Readonly<Record<string, ConteoParaderoBase>>,
): ResumenParaderoConductor[] {
  const ruta = rutas.find((r) => r.id === rutaId);
  if (!ruta) return [];

  const avisoSesion = estado.avisoParadero;

  return ruta.paraderos.map((paradero) => {
    const base = conteoBase[paradero.id] ?? { esperando: 0, llegando: 0 };
    const coincide =
      avisoSesion !== null &&
      avisoSesion.rutaId === ruta.id &&
      avisoSesion.paraderoId === paradero.id;

    return {
      paraderoId: paradero.id,
      nombre: paradero.nombre,
      esperando: base.esperando + (coincide && avisoSesion.tipo === "EN_PARADERO" ? 1 : 0),
      llegando: base.llegando + (coincide && avisoSesion.tipo === "LLEGANDO" ? 1 : 0),
      incluyeEstudiante: coincide ? avisoSesion.tipo : null,
    };
  });
}

function construirTextoRespuesta(
  respuesta: RespuestaRapidaConductor,
  numeroUnidad: string,
  rutaNombre: string,
  nombreParadero: string | null,
): { titulo: string; texto: string } {
  const prefijoParadero = nombreParadero ? ` (${nombreParadero})` : "";
  switch (respuesta) {
    case "LLEGO_2_MIN":
      return {
        titulo: `Unidad ${numeroUnidad}: Llego en 2 min${prefijoParadero}`,
        texto: nombreParadero
          ? `El conductor de la Unidad ${numeroUnidad} (${rutaNombre}) avisó que llega en 2 minutos al paradero ${nombreParadero}.`
          : `El conductor de la Unidad ${numeroUnidad} (${rutaNombre}) avisó que llega en 2 minutos al próximo paradero.`,
      };
    case "BUS_LLENO":
      return {
        titulo: `Unidad ${numeroUnidad}: Bus lleno`,
        texto: `El conductor de la Unidad ${numeroUnidad} (${rutaNombre}) informó que la unidad va con capacidad completa${prefijoParadero}. Espera la siguiente unidad.`,
      };
    case "DESVIO":
      return {
        titulo: `Unidad ${numeroUnidad}: Desvío en ruta`,
        texto: `El conductor de la Unidad ${numeroUnidad} (${rutaNombre}) reportó un desvío temporal${prefijoParadero}.`,
      };
  }
}

/** Publica una respuesta de un toque del conductor hacia los estudiantes (llega por la campana). */
export function aplicarRespuestaRapidaConductor(
  estado: EstadoBurra,
  busId: string,
  respuesta: RespuestaRapidaConductor,
  paraderoId: string | null,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; aviso: Aviso }> {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");

  const meta = RESPUESTAS_RAPIDAS_CONDUCTOR.find((r) => r.id === respuesta);
  if (!meta) return fallo("NO_EXISTE");

  const ruta = rutas.find((r) => r.id === bus.rutaId);
  const rutaNombre = nombreRutaDe(rutas, bus.rutaId);
  const paradero = paraderoId
    ? ruta?.paraderos.find((p) => p.id === paraderoId) ?? null
    : null;

  const { titulo, texto } = construirTextoRespuesta(
    respuesta,
    bus.numeroUnidad,
    rutaNombre,
    paradero?.nombre ?? null,
  );

  const aviso: Aviso = {
    id: `avi-${estado.siguienteId}`,
    titulo,
    texto,
    rutaId: bus.rutaId,
    prioridad: meta.prioridad,
    hora: estado.reloj,
    leido: false,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Respuesta a paradero",
    `Unidad ${bus.numeroUnidad} envió «${meta.etiqueta}» a ${rutaNombre}${paradero ? ` (${paradero.nombre})` : ""}.`,
  );

  return {
    ok: true,
    aviso,
    estado: {
      ...estado,
      avisos: [aviso, ...estado.avisos],
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 1,
    },
  };
}
