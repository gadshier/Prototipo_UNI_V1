import { crearEvento, fallo, nombreRutaDe } from "./comun";
import type { EstadoBurra, Resultado, Ruta } from "./tipos";

/** Inicia el viaje de una unidad desde el inicio de su ruta. */
export function aplicarIniciarViaje(
  estado: EstadoBurra,
  busId: string,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra }> {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");
  if (bus.estado === "AVERIADO") return fallo("BUS_AVERIADO");
  if (bus.viajeIniciado) return fallo("VIAJE_YA_INICIADO");

  const rutaNombre = nombreRutaDe(rutas, bus.rutaId);

  return {
    ok: true,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? {
              ...b,
              estado: "EN_RUTA",
              avance: 0,
              retrasoRestante: 0,
              viajeIniciado: true,
            }
          : b,
      ),
      viajesIniciados: estado.viajesIniciados + 1,
      eventos: [
        crearEvento(
          estado.reloj,
          actor,
          "Iniciar viaje",
          `Unidad ${bus.numeroUnidad} (${rutaNombre}) inició recorrido.`,
        ),
        ...estado.eventos,
      ],
    },
  };
}

/** Finaliza el viaje en curso de una unidad y la deja fuera de servicio. */
export function aplicarFinalizarViaje(
  estado: EstadoBurra,
  busId: string,
  actor: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra }> {
  const bus = estado.buses.find((b) => b.id === busId);
  if (!bus) return fallo("NO_EXISTE");
  if (!bus.viajeIniciado) return fallo("SIN_VIAJE");

  const rutaNombre = nombreRutaDe(rutas, bus.rutaId);

  return {
    ok: true,
    estado: {
      ...estado,
      buses: estado.buses.map((b) =>
        b.id === bus.id
          ? {
              ...b,
              estado: "FUERA_DE_SERVICIO",
              retrasoRestante: 0,
              viajeIniciado: false,
            }
          : b,
      ),
      eventos: [
        crearEvento(
          estado.reloj,
          actor,
          "Finalizar viaje",
          `Unidad ${bus.numeroUnidad} (${rutaNombre}) finalizó su recorrido.`,
        ),
        ...estado.eventos,
      ],
    },
  };
}
