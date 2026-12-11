/** Quita la barra final para comparar rutas («/a/b/» y «/a/b» son la misma). */
export function normalizarRuta(ruta: string): string {
  return ruta.length > 1 ? ruta.replace(/\/+$/, "") : ruta;
}

/**
 * Devuelve la ruta de la lista que mejor coincide con la actual
 * (la coincidencia más larga), o `undefined` si ninguna aplica.
 */
export function rutaActiva(actual: string, rutas: readonly string[]): string | undefined {
  const a = normalizarRuta(actual);
  return rutas
    .filter((r) => {
      const n = normalizarRuta(r);
      return a === n || a.startsWith(`${n}/`);
    })
    .sort((x, y) => normalizarRuta(y).length - normalizarRuta(x).length)[0];
}
