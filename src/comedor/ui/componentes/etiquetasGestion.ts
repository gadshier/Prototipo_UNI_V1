// Añadido A2. Rótulos y colores de «Menús por fecha» y «No recogidos».
import { CalendarClock, CircleAlert, CircleCheck, CircleDot, PencilLine, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { EstadoMenu, EstadoNoRecogido } from "@/comedor/aplicacion";
import type { TonoEstado } from "@/compartido/componentes/ChipEstado";

type InfoChip = { tono: TonoEstado; texto: string; icono: LucideIcon; clase?: string };

/**
 * Borrador gris, Programado oro, Publicado verde, Servido neutro. El oro no tiene tono de estado
 * propio: se aplica sobre el chip con clases del tema (texto granate oscuro sobre oro suave, 10:1).
 */
export const CHIP_MENU: Record<EstadoMenu, InfoChip> = {
  BORRADOR: { tono: "gris", texto: "Borrador", icono: PencilLine },
  PROGRAMADO: {
    tono: "acento",
    texto: "Programado",
    icono: CalendarClock,
    clase: "border-oro bg-oro-suave text-acento-fuerte",
  },
  PUBLICADO: { tono: "verde", texto: "Publicado", icono: CircleCheck },
  SERVIDO: { tono: "gris", texto: "Servido", icono: UtensilsCrossed, clase: "border-linea bg-hundida text-texto-suave" },
};

/** Filete izquierdo de la celda del calendario, del color de su estado. */
export const FILETE_MENU: Record<EstadoMenu, string> = {
  BORRADOR: "border-l-gris",
  PROGRAMADO: "border-l-oro",
  PUBLICADO: "border-l-verde",
  SERVIDO: "border-l-linea-fuerte",
};

export const PLURAL_MENU: Record<EstadoMenu, [string, string]> = {
  BORRADOR: ["borrador", "borradores"],
  PROGRAMADO: ["programado", "programados"],
  PUBLICADO: ["publicado", "publicados"],
  SERVIDO: ["servido", "servidos"],
};

export const CHIP_NO_RECOGIDO: Record<EstadoNoRecogido, InfoChip> = {
  POR_REVISAR: { tono: "ambar", texto: "Por revisar", icono: CircleDot },
  JUSTIFICACION_ACEPTADA: { tono: "verde", texto: "Justificación aceptada", icono: CircleCheck },
  FALTA_REGISTRADA: { tono: "rojo", texto: "Falta registrada", icono: CircleAlert },
};
