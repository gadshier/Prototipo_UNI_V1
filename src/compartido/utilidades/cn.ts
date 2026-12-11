import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
 * tailwind-merge debe conocer los tokens propios del tema; si no, confunde
 * `text-nota` (tamaño) con `text-texto` (color) y borra uno de los dos.
 * Mantener en sincronía con @theme de tema/estilos.css.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["nota", "cuerpo-sm", "cuerpo", "subtitulo", "titulo", "titulo-xl", "cifra", "cifra-xl"],
      radius: ["control", "tarjeta", "panel"],
      shadow: ["1", "2", "3"],
      font: ["display"],
      ease: ["salida", "movimiento"],
    },
  },
});

/** Une clases de Tailwind resolviendo conflictos (la última gana). */
export function cn(...entradas: ClassValue[]) {
  return twMerge(clsx(entradas));
}
