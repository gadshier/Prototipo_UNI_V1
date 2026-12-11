import { fallo } from "./comun";
import type {
  EstadoBurra,
  Resultado,
  Ruta,
  Sentido,
  TurnoHorario,
} from "./tipos";

/** Cambia la ruta seleccionada y ajusta el paradero al favorito si pertenece a ella, o al primero. */
export function aplicarSeleccionarRuta(
  estado: EstadoBurra,
  rutaId: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra }> {
  const ruta = rutas.find((r) => r.id === rutaId);
  if (!ruta) return fallo("NO_EXISTE");

  const favoritoEnRuta =
    estado.preferencias.favorito !== null &&
    ruta.paraderos.some((p) => p.id === estado.preferencias.favorito);

  const paraderoId = favoritoEnRuta
    ? (estado.preferencias.favorito as string)
    : ruta.paraderos[0].id;

  return {
    ok: true,
    estado: {
      ...estado,
      preferencias: {
        ...estado.preferencias,
        rutaId: ruta.id,
        paraderoId,
      },
    },
  };
}

/** Cambia el paradero seleccionado dentro de la ruta activa. */
export function aplicarSeleccionarParadero(
  estado: EstadoBurra,
  paraderoId: string,
  rutas: Ruta[],
): Resultado<{ estado: EstadoBurra }> {
  const ruta = rutas.find((r) => r.id === estado.preferencias.rutaId);
  if (!ruta || !ruta.paraderos.some((p) => p.id === paraderoId)) {
    return fallo("NO_EXISTE");
  }

  return {
    ok: true,
    estado: {
      ...estado,
      preferencias: {
        ...estado.preferencias,
        paraderoId,
      },
    },
  };
}

/** Marca o desmarca el paradero actualmente seleccionado como favorito. */
export function aplicarAlternarFavorito(estado: EstadoBurra): EstadoBurra {
  const { paraderoId, favorito } = estado.preferencias;
  return {
    ...estado,
    preferencias: {
      ...estado.preferencias,
      favorito: favorito === paraderoId ? null : paraderoId,
    },
  };
}

/** Cambia el sentido de viaje mostrado en preferencias. */
export function aplicarCambiarSentido(
  estado: EstadoBurra,
  sentido: Sentido,
): EstadoBurra {
  return {
    ...estado,
    preferencias: {
      ...estado.preferencias,
      sentido,
    },
  };
}

/** Cambia la pestaña de turno horario en preferencias. */
export function aplicarCambiarTurno(
  estado: EstadoBurra,
  turno: TurnoHorario,
): EstadoBurra {
  return {
    ...estado,
    preferencias: {
      ...estado.preferencias,
      turno,
    },
  };
}

/** Marca un aviso como leído en la bandeja del estudiante. */
export function aplicarMarcarAvisoLeido(
  estado: EstadoBurra,
  avisoId: string,
): EstadoBurra {
  if (!estado.avisos.some((a) => a.id === avisoId && !a.leido)) {
    return estado;
  }
  return {
    ...estado,
    avisos: estado.avisos.map((a) =>
      a.id === avisoId ? { ...a, leido: true } : a,
    ),
  };
}
