import type { PersistStorage, StorageValue } from "zustand/middleware";

/**
 * Acceso a localStorage que nunca lanza (PLAN_DEMO_SIN_FALLOS §2).
 *
 * - Si el navegador no deja leer ni escribir (modo privado, cuota llena,
 *   almacenamiento deshabilitado), se trabaja en memoria: la demo sigue,
 *   solo que no sobrevive a recargar la página. Tras un fallo no se vuelve a
 *   intentar escribir en el navegador durante `PAUSA_TRAS_FALLO_MS`.
 * - Lo que no se pudo escribir queda en memoria y tiene prioridad al leer,
 *   para que una nueva hidratación no devuelva un estado viejo.
 * - Escrituras espaciadas (`guardarCadaMs`): se guarda la última versión cada
 *   cierto tiempo y siempre al ocultar o cerrar la página (`pagehide`,
 *   `visibilitychange`). Lo pendiente también tiene prioridad al leer.
 */

/** Prefijo de todas las claves de las demos (`uni-comedor-v2`, `uni-burra-v2`…). */
export const PREFIJO_DEMO = "uni-";

/** Tras un fallo de escritura (seguridad o cuota), cuánto se espera para volver a intentarlo. */
export const PAUSA_TRAS_FALLO_MS = 30_000;

const memoria = new Map<string, string>();
const pendientes = new Map<string, string>();
const temporizadores = new Map<string, ReturnType<typeof setTimeout>>();
let escriturasDetenidas = false;
let avisoDado = false;
let sinNavegadorHasta = 0;
let oyentesPagina = false;

function navegador(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function avisarUnaVez() {
  if (avisoDado) return;
  avisoDado = true;
  console.warn("El navegador no permite guardar la demo; se mantiene solo mientras la página esté abierta.");
}

/**
 * Una sola vez por página: volcar lo pendiente al ocultarla o cerrarla, y
 * volver a permitir escrituras si la página regresa desde la caché del
 * navegador (la recarga de un reinicio no llegó a ocurrir).
 */
function escucharPagina() {
  if (oyentesPagina || typeof window === "undefined") return;
  oyentesPagina = true;
  try {
    window.addEventListener("pagehide", () => volcarPendientes());
    window.addEventListener("pageshow", (evento) => {
      if (evento.persisted) escriturasDetenidas = false;
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") volcarPendientes();
    });
  } catch {
    // Sin eventos de página: las escrituras espaciadas igual salen por su temporizador.
  }
}

export function leerTexto(clave: string): string | null {
  const pendiente = pendientes.get(clave);
  if (pendiente !== undefined) return pendiente;
  const enMemoria = memoria.get(clave);
  if (enMemoria !== undefined) return enMemoria;
  try {
    return navegador()?.getItem(clave) ?? null;
  } catch {
    return null;
  }
}

export function escribirTexto(clave: string, texto: string): void {
  if (escriturasDetenidas) return;
  if (Date.now() < sinNavegadorHasta) {
    memoria.set(clave, texto);
    return;
  }
  try {
    const almacen = navegador();
    if (!almacen) throw new Error("sin almacenamiento");
    almacen.setItem(clave, texto);
    memoria.delete(clave);
  } catch {
    memoria.set(clave, texto);
    sinNavegadorHasta = Date.now() + PAUSA_TRAS_FALLO_MS;
    avisarUnaVez();
  }
}

function cancelarPendiente(clave: string) {
  const temporizador = temporizadores.get(clave);
  if (temporizador !== undefined) clearTimeout(temporizador);
  temporizadores.delete(clave);
  pendientes.delete(clave);
}

function volcar(clave: string) {
  const texto = pendientes.get(clave);
  cancelarPendiente(clave);
  if (texto !== undefined) escribirTexto(clave, texto);
}

/** Escribe ya lo que esté pendiente de las escrituras espaciadas. */
export function volcarPendientes(): void {
  for (const clave of [...pendientes.keys()]) volcar(clave);
}

/** Guarda `texto` como pendiente y lo escribe a lo sumo una vez cada `cadaMs`. */
export function escribirEspaciado(clave: string, texto: string, cadaMs: number): void {
  if (escriturasDetenidas) return;
  if (!(cadaMs > 0)) {
    escribirTexto(clave, texto);
    return;
  }
  escucharPagina();
  pendientes.set(clave, texto);
  if (!temporizadores.has(clave)) temporizadores.set(clave, setTimeout(() => volcar(clave), cadaMs));
}

export function quitarTexto(clave: string): void {
  cancelarPendiente(clave);
  memoria.delete(clave);
  try {
    navegador()?.removeItem(clave);
  } catch {
    // Nada que hacer: si no se puede borrar, tampoco se pudo guardar.
  }
}

/**
 * Borra todas las claves con el prefijo de las demos (por defecto `uni-`).
 * Devuelve las claves borradas.
 */
export function borrarDemosGuardadas(prefijo: string = PREFIJO_DEMO): string[] {
  const claves = new Set<string>();
  for (const clave of [...memoria.keys(), ...pendientes.keys()]) if (clave.startsWith(prefijo)) claves.add(clave);
  try {
    const almacen = navegador();
    if (almacen) {
      // Primero se recogen y luego se borran: borrar mientras se recorre salta claves.
      for (let i = 0; i < almacen.length; i++) {
        const clave = almacen.key(i);
        if (clave?.startsWith(prefijo)) claves.add(clave);
      }
    }
  } catch {
    // Sin acceso: solo queda la memoria.
  }
  for (const clave of claves) quitarTexto(clave);
  return [...claves];
}

/**
 * Deja de escribir en el navegador hasta que la página se recargue. Se usa justo
 * antes de reiniciar con recarga completa, para que una acción en curso (p. ej.
 * el reloj de La Burra) no vuelva a guardar el estado viejo. Descarta lo pendiente.
 * Si la recarga no llega a ocurrir, `permitirEscrituras` (o volver a la página
 * desde la caché del navegador) deshace el bloqueo.
 */
export function detenerEscrituras(): void {
  escucharPagina();
  escriturasDetenidas = true;
  for (const clave of [...pendientes.keys()]) cancelarPendiente(clave);
}

/** Vuelve a permitir escrituras (la recarga de un reinicio no ocurrió). */
export function permitirEscrituras(): void {
  escriturasDetenidas = false;
}

/** Solo para pruebas: vuelve a permitir escrituras y vacía la memoria y lo pendiente. */
export function reiniciarAlmacenamientoParaPruebas(): void {
  escriturasDetenidas = false;
  avisoDado = false;
  sinNavegadorHasta = 0;
  memoria.clear();
  for (const clave of [...pendientes.keys()]) cancelarPendiente(clave);
}

export type OpcionesAlmacenamiento = {
  /** Escribir a lo sumo una vez cada tantos ms (0 o sin definir: al instante). */
  guardarCadaMs?: number;
};

/**
 * Almacenamiento para `persist` de Zustand que nunca lanza: si lo guardado no
 * es JSON válido, lo descarta y devuelve `null` (se arranca de la semilla).
 */
export function crearAlmacenamientoSeguro<S>({ guardarCadaMs = 0 }: OpcionesAlmacenamiento = {}): PersistStorage<S> {
  return {
    getItem: (clave) => {
      const texto = leerTexto(clave);
      if (texto === null) return null;
      try {
        const valor: unknown = JSON.parse(texto);
        if (typeof valor === "object" && valor !== null && "state" in valor) return valor as StorageValue<S>;
      } catch {
        // JSON inválido: se trata como si no hubiera nada guardado.
      }
      quitarTexto(clave);
      return null;
    },
    setItem: (clave, valor) => {
      let texto: string;
      try {
        texto = JSON.stringify(valor);
      } catch {
        return;
      }
      escribirEspaciado(clave, texto, guardarCadaMs);
    },
    removeItem: (clave) => quitarTexto(clave),
  };
}
