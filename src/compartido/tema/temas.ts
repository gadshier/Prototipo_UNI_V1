/**
 * Temas de color. `granate` es el definitivo y el único que se muestra.
 * `azul` queda como variante en paleta.css, SIN selector en la interfaz:
 * para verlo, poner data-tema="azul" en <html> (herramientas del navegador)
 * o cambiar TEMA_POR_DEFECTO.
 */
export const TEMAS = [
  { id: "granate", nombre: "Granate" },
  { id: "azul", nombre: "Azul" },
] as const;

export type IdTema = (typeof TEMAS)[number]["id"];

export const TEMA_POR_DEFECTO: IdTema = "granate";

export function esTemaValido(valor: unknown): valor is IdTema {
  return TEMAS.some((t) => t.id === valor);
}
