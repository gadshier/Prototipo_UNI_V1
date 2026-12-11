import { crearEvento, fallo, nombreRutaDe, rotuloIncidencia } from "./comun";
import { busesDisponiblesParaReemplazo } from "./simulador";
import type {
  Aviso,
  EstadoBurra,
  PrioridadAviso,
  Resultado,
  Ruta,
} from "./tipos";

export function aplicarGestionarIncidencia(
  estado: EstadoBurra,
  id: string,
  nuevoEstado: "EN_REVISION" | "RESUELTA",
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra }> {
  const inc = estado.incidencias.find((i) => i.id === id);
  if (!inc) return fallo("NO_EXISTE");

  if (inc.estado === "RESUELTA") return fallo("TRANSICION_NO_PERMITIDA");
  if (inc.estado === "EN_REVISION" && nuevoEstado === "EN_REVISION") {
    return fallo("TRANSICION_NO_PERMITIDA");
  }

  let busesActualizados = estado.buses;
  if (nuevoEstado === "RESUELTA" && inc.busId) {
    if (inc.tipo === "AVERIA") {
      busesActualizados = estado.buses.map((b) => {
        if (b.id !== inc.busId) return b;
        return { ...b, estado: b.viajeIniciado ? "EN_RUTA" : "DETENIDO" };
      });
    } else if (inc.tipo === "RETRASO") {
      busesActualizados = estado.buses.map((b) =>
        b.id === inc.busId ? { ...b, retrasoRestante: 0 } : b,
      );
    }
  }

  const incidenciasActualizadas = estado.incidencias.map((i) => {
    if (i.id !== id) return i;
    return {
      ...i,
      estado: nuevoEstado,
      resueltaEn: nuevoEstado === "RESUELTA" ? estado.reloj : i.resueltaEn,
    };
  });

  const evento = crearEvento(
    estado.reloj,
    actor,
    nuevoEstado === "RESUELTA" ? "Resolver incidencia" : "Revisar incidencia",
    `${rotuloIncidencia(inc, estado, rutas)} pasó a ${nuevoEstado === "RESUELTA" ? "Resuelta" : "En revisión"}.`,
  );

  return {
    ok: true,
    estado: {
      ...estado,
      buses: busesActualizados,
      incidencias: incidenciasActualizadas,
      eventos: [evento, ...estado.eventos],
    },
  };
}

export function aplicarAsignarReemplazo(
  estado: EstadoBurra,
  incidenciaId: string,
  busId: string,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; aviso: Aviso }> {
  const inc = estado.incidencias.find((i) => i.id === incidenciaId);
  const bus = estado.buses.find((b) => b.id === busId);
  if (!inc || !bus) return fallo("NO_EXISTE");
  if (inc.estado === "RESUELTA") return fallo("TRANSICION_NO_PERMITIDA");

  const disponibles = busesDisponiblesParaReemplazo(estado);
  if (!disponibles.some((b) => b.id === busId)) {
    return fallo("BUS_NO_DISPONIBLE");
  }

  const rutaNombre = nombreRutaDe(rutas, inc.rutaId);
  const aviId = `avi-${estado.siguienteId}`;

  const aviso: Aviso = {
    id: aviId,
    titulo: `Reemplazo asignado: Unidad ${bus.numeroUnidad}`,
    texto: `La Unidad ${bus.numeroUnidad} fue asignada como reemplazo en la ruta ${rutaNombre} (referencial).`,
    rutaId: inc.rutaId,
    prioridad: "INFORMATIVA",
    hora: estado.reloj,
    incidenciaId: inc.id,
    leido: false,
  };

  const evento = crearEvento(
    estado.reloj,
    actor,
    "Asignar reemplazo",
    `Unidad ${bus.numeroUnidad} asignada como reemplazo (${rotuloIncidencia(inc, estado, rutas)}, ${rutaNombre}).`,
  );

  return {
    ok: true,
    aviso,
    estado: {
      ...estado,
      incidencias: estado.incidencias.map((i) =>
        i.id === inc.id ? { ...i, busReemplazoId: bus.id } : i,
      ),
      avisos: [aviso, ...estado.avisos],
      eventos: [evento, ...estado.eventos],
      siguienteId: estado.siguienteId + 1,
    },
  };
}

export function aplicarPublicarAviso(
  estado: EstadoBurra,
  titulo: string,
  texto: string,
  rutaId: string | "TODAS",
  prioridad: PrioridadAviso,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra; aviso: Aviso }> {
  const tituloLimpio = titulo.trim();
  const textoLimpio = texto.trim();
  if (!tituloLimpio || !textoLimpio) return fallo("TEXTO_VACIO");

  if (rutaId !== "TODAS" && !rutas.some((r) => r.id === rutaId)) {
    return fallo("NO_EXISTE");
  }

  const aviso: Aviso = {
    id: `avi-${estado.siguienteId}`,
    titulo: tituloLimpio,
    texto: textoLimpio,
    rutaId,
    prioridad,
    hora: estado.reloj,
    leido: false,
  };

  const destino =
    rutaId === "TODAS" ? "todas las rutas" : nombreRutaDe(rutas, rutaId);
  const evento = crearEvento(
    estado.reloj,
    actor,
    "Publicar aviso",
    `Aviso "${tituloLimpio}" publicado para ${destino}.`,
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
