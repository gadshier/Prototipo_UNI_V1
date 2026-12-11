import { normalizarRuta } from "./componentes/rutas";

/**
 * Lista única de las pantallas que aparecen en la navegación (PLAN_DEMO_SIN_FALLOS §1.1):
 * lo que no esté terminado y probado se oculta. Para mostrar una pantalla,
 * cambia su `false` por `true`. Nada más.
 *
 * Una pantalla oculta no tiene enlace en la barra lateral ni en el selector de
 * rol, y quien entre por su dirección va a la pantalla principal del rol.
 * Las rutas que no están en la lista (p. ej. la portada) siempre se muestran.
 */
export const PANTALLAS_VISIBLES: Readonly<Record<string, boolean>> = {
  // Portal e integraciones propuestas
  "/integracion/intralu/": true,
  "/integracion/mesa-de-partes/": true,
  // Comedor UNI
  "/comedor/estudiante/": true,
  "/comedor/operador/": true,
  "/comedor/admin/": true,
  "/comedor/admin/cupos/": true,
  // Oculta (O1-C, letra L): la liberación por vencimiento y su aviso ahora son automáticos.
  "/comedor/admin/espera/": false,
  "/comedor/admin/analitica/": true,
  // Añadido A2: menús por fecha y no recogidos.
  "/comedor/admin/menus/": true,
  "/comedor/admin/no-recogidos/": true,
  // La Burra UNI
  "/burra/estudiante/": true,
  "/burra/conductor/": true,
  "/burra/admin/": true,
  "/burra/admin/indicadores/": true,
  "/burra/admin/flota/": true,
};

function buscar(ruta: string, lista: Readonly<Record<string, boolean>>): boolean | undefined {
  const n = normalizarRuta(ruta);
  for (const [clave, visible] of Object.entries(lista)) {
    if (normalizarRuta(clave) === n) return visible;
  }
  return undefined;
}

/** `true` si la ruta se puede mostrar y enlazar. Las rutas fuera de la lista, sí. */
export function esRutaVisible(ruta: string, lista = PANTALLAS_VISIBLES): boolean {
  return buscar(ruta, lista) ?? true;
}

/**
 * Pantalla principal del rol al que pertenece una ruta oculta: la ruta padre
 * visible más cercana (`/comedor/admin/cupos/` → `/comedor/admin/`), o la portada.
 */
export function rutaPrincipal(ruta: string, lista = PANTALLAS_VISIBLES): string {
  const partes = normalizarRuta(ruta).split("/").filter(Boolean);
  while (partes.length > 0) {
    partes.pop();
    const padre = partes.length ? `/${partes.join("/")}/` : "/";
    if (buscar(padre, lista) === true) return padre;
  }
  return "/";
}

/** Deja solo los enlaces a pantallas visibles. */
export function soloVisibles<E extends { ruta: string }>(enlaces: readonly E[], lista = PANTALLAS_VISIBLES): E[] {
  return enlaces.filter((e) => esRutaVisible(e.ruta, lista));
}
