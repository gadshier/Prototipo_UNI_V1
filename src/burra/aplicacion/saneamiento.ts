import { BUS_DEMO_ID } from "../dominio/constantes";
import type { EstadoBurra, Ruta } from "../dominio/tipos";

/**
 * Repara lo guardado que tiene la forma correcta pero un contenido imposible
 * (datos viejos o editados a mano). Devuelve el MISMO objeto si todo está bien.
 *
 * - Una unidad con ruta desconocida o avance no numérico, o la falta de la Unidad 03
 *   del conductor: la flota ya no es coherente y se vuelve a la semilla completa.
 * - Un elemento vacío (null) o que no es objeto dentro de la flota: también semilla.
 * - Ruta, paradero o favorito de preferencias inexistentes: se corrigen solo esos campos.
 * - Reemplazo asignado a una unidad inexistente: la incidencia queda sin reemplazo.
 * - Elementos vacíos (null) o que no son objeto en incidencias o avisos: se descartan.
 */
export function sanearEstado(
  estado: EstadoBurra,
  rutas: Ruta[],
  semilla: () => EstadoBurra,
): EstadoBurra {
  const flotaValida =
    Array.isArray(estado.buses) &&
    estado.buses.every((b) => b !== null && typeof b === "object") &&
    estado.buses.some((b) => b.id === BUS_DEMO_ID) &&
    estado.buses.every(
      (b) => rutas.some((r) => r.id === b.rutaId) && Number.isFinite(b.avance),
    );
  if (!flotaValida) return semilla();

  const pref = estado.preferencias;
  const todos = new Set(rutas.flatMap((r) => r.paraderos.map((p) => p.id)));
  const favorito = pref.favorito !== null && todos.has(pref.favorito) ? pref.favorito : null;
  let ruta = rutas.find((r) => r.id === pref.rutaId);
  if (!ruta) {
    const rutaSemilla = semilla().preferencias.rutaId;
    ruta = rutas.find((r) => r.id === rutaSemilla) ?? rutas[0];
  }
  const paraderoEnRuta = (id: string | null) =>
    id !== null && ruta.paraderos.some((p) => p.id === id);
  const paraderoId = paraderoEnRuta(pref.paraderoId)
    ? pref.paraderoId
    : paraderoEnRuta(favorito)
      ? (favorito as string)
      : ruta.paraderos[0].id;

  const idsFlota = new Set(estado.buses.map((b) => b.id));
  const esObjeto = (x: unknown) => x !== null && typeof x === "object";
  const incidenciasOk =
    Array.isArray(estado.incidencias) && estado.incidencias.every(esObjeto);
  const avisosOk = Array.isArray(estado.avisos) && estado.avisos.every(esObjeto);
  const incidencias = (Array.isArray(estado.incidencias) ? estado.incidencias : []).filter(
    esObjeto,
  );
  const reemplazoRoto = incidencias.some(
    (i) => i.busReemplazoId !== undefined && !idsFlota.has(i.busReemplazoId),
  );
  const prefIgual =
    ruta.id === pref.rutaId && paraderoId === pref.paraderoId && favorito === pref.favorito;

  // Saneamiento seguro de los campos nuevos (turno, aviso de paradero y mantenimiento).
  const turnoOk =
    esObjeto(estado.turnoConductor) &&
    (estado.turnoConductor.estado === "INICIADO" || estado.turnoConductor.estado === "CERRADO") &&
    idsFlota.has(estado.turnoConductor.busId) &&
    rutas.some((r) => r.id === estado.turnoConductor.rutaId) &&
    Number.isFinite(estado.turnoConductor.horometroInicial) &&
    Array.isArray(estado.turnoConductor.chequeo);

  const avisoParaderoOk =
    estado.avisoParadero === null ||
    (esObjeto(estado.avisoParadero) &&
      rutas.some(
        (r) =>
          r.id === estado.avisoParadero?.rutaId &&
          r.paraderos.some((p) => p.id === estado.avisoParadero?.paraderoId),
      ) &&
      (estado.avisoParadero.tipo === "EN_PARADERO" ||
        estado.avisoParadero.tipo === "LLEGANDO"));

  const mantenimientoOk =
    Array.isArray(estado.mantenimientoFlota) &&
    estado.mantenimientoFlota.every(
      (m) =>
        esObjeto(m) &&
        idsFlota.has(m.busId) &&
        Number.isFinite(m.horometro) &&
        Number.isFinite(m.ultimoMantenimientoH) &&
        Number.isFinite(m.consumoGalHora),
    ) &&
    estado.buses.every((b) => estado.mantenimientoFlota.some((m) => m.busId === b.id));

  if (
    prefIgual &&
    !reemplazoRoto &&
    incidenciasOk &&
    avisosOk &&
    turnoOk &&
    avisoParaderoOk &&
    mantenimientoOk
  ) {
    return estado;
  }

  let saneado: EstadoBurra = estado;
  let estadoBase: EstadoBurra | null = null;
  const base = () => (estadoBase ??= semilla());

  if (!prefIgual) {
    saneado = { ...saneado, preferencias: { ...pref, rutaId: ruta.id, paraderoId, favorito } };
  }
  if (!avisosOk) {
    saneado = {
      ...saneado,
      avisos: (Array.isArray(estado.avisos) ? estado.avisos : []).filter(esObjeto),
    };
  }
  if (reemplazoRoto || !incidenciasOk) {
    saneado = {
      ...saneado,
      incidencias: incidencias.map((i) => {
        if (i.busReemplazoId === undefined || idsFlota.has(i.busReemplazoId)) return i;
        const { busReemplazoId: _roto, ...resto } = i;
        void _roto;
        return resto;
      }),
    };
  }
  if (!turnoOk) {
    saneado = { ...saneado, turnoConductor: base().turnoConductor };
  }
  if (!avisoParaderoOk) {
    saneado = { ...saneado, avisoParadero: null };
  }
  if (!mantenimientoOk) {
    saneado = { ...saneado, mantenimientoFlota: base().mantenimientoFlota };
  }
  return saneado;
}
