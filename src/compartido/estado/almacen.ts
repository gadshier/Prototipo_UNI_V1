import { useEffect, useState } from "react";
import { create, type StateCreator, type StoreApi, type UseBoundStore } from "zustand";
import { persist, type PersistOptions } from "zustand/middleware";
import { PREFIJO_DEMO, crearAlmacenamientoSeguro, quitarTexto, volcarPendientes } from "./almacenamientoSeguro";

type ConPersistencia<T> = {
  persist: {
    rehydrate: () => Promise<void> | void;
    hasHydrated: () => boolean;
    getOptions: () => Partial<PersistOptions<T, Partial<T>>>;
    clearStorage: () => void;
    onFinishHydration: (fn: (estado: T) => void) => () => void;
  };
};

/** Almacén Zustand con persistencia en localStorage. */
export type AlmacenPersistente<T> = UseBoundStore<StoreApi<T>> & ConPersistencia<T>;

export type OpcionesAlmacen<T> = {
  /** Versión del formato guardado. Súbela si cambia la forma del estado. */
  version?: number;
  /** Qué parte del estado se guarda. Por defecto, todo lo que no es función. */
  partialize?: (estado: T) => Partial<T>;
  /**
   * Escribir en el navegador a lo sumo una vez cada tantos ms (por defecto, al
   * instante). Para estados que cambian solos muy seguido (el reloj de La Burra).
   * Lo pendiente se escribe siempre al ocultar, recargar o cerrar la página.
   */
  guardarCadaMs?: number;
};

/**
 * Clave de «época de reinicio»: cuando una ventana reinicia con «Reiniciar demo»,
 * escribe aquí qué almacenes tenía abiertos y las demás ventanas los devuelven a
 * la semilla (también los que no sincronizan, como La Burra).
 */
export const CLAVE_REINICIO = `${PREFIJO_DEMO}reinicio`;

function soloDatos<T>(estado: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(estado as Record<string, unknown>).filter(
      ([, valor]) => typeof valor !== "function",
    ),
  ) as Partial<T>;
}

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Si el valor inicial es `null`/`undefined`, se acepta cualquier cosa (el campo
 * es opcional). Si no, mismo `typeof`, misma condición de lista y nunca `null`.
 */
function mismoTipo(guardado: unknown, inicial: unknown): boolean {
  if (inicial === null || inicial === undefined) return true;
  if (guardado === null) return false;
  return typeof guardado === typeof inicial && Array.isArray(guardado) === Array.isArray(inicial);
}

/**
 * Une lo guardado con el estado actual solo si tiene la forma esperada: un
 * objeto con todos los campos de datos del estado inicial y de tipos compatibles.
 * Si no, devuelve `null` (se queda con el estado actual: la semilla al arrancar).
 * Las claves desconocidas y las funciones guardadas se ignoran.
 */
function unirSiValido<T extends object>(guardado: unknown, actual: T, datosIniciales: Partial<T>): T | null {
  if (!esObjetoPlano(guardado)) return null;
  const iniciales = datosIniciales as Record<string, unknown>;
  const elegido: Record<string, unknown> = {};
  for (const campo of Object.keys(iniciales)) {
    // JSON no guarda `undefined`: un campo que empieza indefinido puede faltar.
    if (!(campo in guardado) && iniciales[campo] === undefined) continue;
    if (!(campo in guardado) || !mismoTipo(guardado[campo], iniciales[campo])) return null;
    elegido[campo] = guardado[campo];
  }
  return { ...actual, ...elegido };
}

/**
 * Crea un almacén Zustand que se guarda en localStorage bajo `clave`.
 *
 * No lee localStorage al crearse (`skipHydration`): así el HTML estático y el
 * primer render del navegador coinciden. La lectura la hace
 * `useAlmacenSincronizado` (o `iniciarPersistencia`) al montar.
 *
 * A prueba de daños: si lo guardado está corrupto, es de otra `version`, le
 * faltan campos, trae `null` donde no corresponde o el navegador no deja
 * guardar, arranca con el estado inicial, borra lo dañado y sigue funcionando
 * sin excepciones (ver `almacenamientoSeguro.ts`).
 */
export function crearAlmacen<T extends object>(
  clave: string,
  creador: StateCreator<T, [], []>,
  opciones: OpcionesAlmacen<T> = {},
): AlmacenPersistente<T> {
  const partialize = opciones.partialize ?? soloDatos;
  let datosIniciales: Partial<T> | undefined;
  const almacen = create<T>()(
    persist(creador as StateCreator<T, [], [["zustand/persist", unknown]]>, {
      name: clave,
      version: opciones.version ?? 0,
      storage: crearAlmacenamientoSeguro<Partial<T>>({ guardarCadaMs: opciones.guardarCadaMs }),
      partialize,
      // Otra versión: se descarta lo guardado (sin `migrate`, Zustand escribe un error en la consola).
      migrate: () => ({}),
      merge: (guardado, actual) => {
        datosIniciales ??= partialize(almacen.getInitialState());
        const unido = unirSiValido(guardado, actual, datosIniciales);
        if (unido !== null) return unido;
        // `undefined` = no había nada guardado. Si había algo y no sirve, se borra.
        if (guardado !== undefined) quitarTexto(clave);
        return actual;
      },
      skipHydration: true,
    }),
  );
  return almacen as unknown as AlmacenPersistente<T>;
}

/* ------------------------------------------------------------------ */
/* Un solo oyente del evento `storage` por almacén (aunque lo usen varios componentes). */

type Registro = { montados: number; sincronizan: number; quitar: () => void };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const registros = new Map<AlmacenPersistente<any>, Registro>();

function volverASemilla<T extends object>(almacen: AlmacenPersistente<T>) {
  almacen.setState(almacen.getInitialState(), true);
  // Se escribe ya (sin esperar a la escritura espaciada) para que una ventana que
  // recarga en este momento no lea el estado viejo.
  volcarPendientes();
}

function afectaReinicio(valor: string | null, clave: string): boolean {
  if (valor === null) return false;
  try {
    const datos: unknown = JSON.parse(valor);
    const claves = esObjetoPlano(datos) ? datos.claves : undefined;
    return Array.isArray(claves) && claves.includes(clave);
  } catch {
    return false;
  }
}

function suscribir<T extends object>(almacen: AlmacenPersistente<T>, sincroniza: boolean): () => void {
  let registro = registros.get(almacen);
  if (!registro) {
    const clave = almacen.persist.getOptions().name ?? "";
    const actual: Registro = { montados: 0, sincronizan: 0, quitar: () => {} };
    const alCambiar = (evento: StorageEvent) => {
      try {
        if (evento.storageArea && evento.storageArea !== window.localStorage) return;
      } catch {
        return;
      }
      // Otra ventana pulsó «Reiniciar demo» con este almacén abierto.
      if (evento.key === CLAVE_REINICIO) {
        if (afectaReinicio(evento.newValue, clave)) volverASemilla(almacen);
        return;
      }
      if (evento.key !== null && evento.key !== clave) return;
      // Borrado (reinicio con recarga, `?reiniciar=1`, recuperación o `localStorage.clear()`):
      // siempre se vuelve a la semilla, aunque el almacén no sincronice ventanas.
      if (evento.newValue === null) {
        volverASemilla(almacen);
        return;
      }
      if (actual.sincronizan > 0) void almacen.persist.rehydrate();
    };
    window.addEventListener("storage", alCambiar);
    actual.quitar = () => window.removeEventListener("storage", alCambiar);
    registros.set(almacen, actual);
    registro = actual;
  }
  const r = registro;
  r.montados++;
  if (sincroniza) r.sincronizan++;
  let activo = true;
  return () => {
    if (!activo) return;
    activo = false;
    r.montados--;
    if (sincroniza) r.sincronizan--;
    if (r.montados <= 0) {
      r.quitar();
      registros.delete(almacen);
    }
  };
}

/** Claves de los almacenes que esta ventana tiene abiertos ahora. */
export function clavesAbiertas(): string[] {
  return [...registros.keys()].map((a) => a.persist.getOptions().name ?? "").filter(Boolean);
}

/**
 * Avisa a las demás ventanas de que esta reinició sus almacenes abiertos, para
 * que también vuelvan a la semilla. Escribe ya lo pendiente. No lanza nunca.
 * Lo llama `BotonReiniciarDemo` después del reinicio del módulo.
 */
export function anunciarReinicio(): void {
  volcarPendientes();
  try {
    window.localStorage.setItem(CLAVE_REINICIO, JSON.stringify({ claves: clavesAbiertas(), t: Date.now() }));
  } catch {
    // Sin almacenamiento compartido no hay otras ventanas que avisar.
  }
}

/**
 * Lee lo guardado y escucha el evento `storage`: cuando otra ventana del mismo
 * navegador cambia este almacén, esta ventana se actualiza. Si la otra ventana
 * lo borra o lo reinicia, se vuelve al estado inicial. Devuelve la función para
 * dejar de escuchar.
 *
 * Solo sincroniza ventanas del mismo navegador; no entre equipos distintos.
 */
export function iniciarPersistencia<T extends object>(almacen: AlmacenPersistente<T>): () => void {
  void almacen.persist.rehydrate();
  return suscribir(almacen, true);
}

export type OpcionesSincronizacion = {
  /**
   * Escuchar los cambios hechos en otras ventanas del mismo navegador.
   * Por defecto `true` (Comedor). La Burra pasa `false`: cada ventana movería
   * el reloj de la simulación. Aun con `false`, un
   * reinicio hecho en otra ventana devuelve este almacén a la semilla.
   */
  sincronizarVentanas?: boolean;
};

/**
 * Gancho para la UI: hidrata el almacén al montar, lo mantiene sincronizado
 * con otras ventanas (salvo `sincronizarVentanas: false`) y devuelve `true`
 * cuando ya se leyó lo guardado. Mientras devuelva `false`, mostrar
 * `<CargandoDemo />` (de `@/compartido/componentes`).
 */
export function useAlmacenSincronizado<T extends object>(
  almacen: AlmacenPersistente<T>,
  opciones: OpcionesSincronizacion = {},
): boolean {
  const sincronizarVentanas = opciones.sincronizarVentanas ?? true;
  const [hidratado, setHidratado] = useState(() => almacen.persist.hasHydrated());

  useEffect(() => {
    const quitarFin = almacen.persist.onFinishHydration(() => setHidratado(true));
    void almacen.persist.rehydrate();
    const dejar = suscribir(almacen, sincronizarVentanas);
    return () => {
      quitarFin();
      dejar();
    };
  }, [almacen, sincronizarVentanas]);

  return hidratado;
}
