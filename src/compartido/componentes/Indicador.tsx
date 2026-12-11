import type { ReactNode } from "react";
import { cn } from "@/compartido/utilidades/cn";
import type { TonoEstado } from "./ChipEstado";

const TONO_CIFRA: Record<TonoEstado | "neutro", string> = {
  neutro: "text-texto",
  acento: "text-acento-fuerte",
  verde: "text-verde-texto",
  ambar: "text-ambar-texto",
  rojo: "text-rojo-texto",
  gris: "text-gris-texto",
};

type Props = {
  etiqueta: string;
  valor: ReactNode;
  /** Línea pequeña bajo la cifra (p. ej. «de 500 planificadas»). */
  detalle?: ReactNode;
  /**
   * Muestra el sello «Simulado». Por defecto `true`: en estos prototipos toda
   * cifra es de demostración. Pasa `false` solo si el valor no es inventado.
   */
  simulado?: boolean;
  /** Texto del sello (p. ej. «Indicadores simulados»). */
  textoSello?: string;
  tono?: TonoEstado | "neutro";
  /** Icono pequeño junto a la etiqueta. */
  icono?: ReactNode;
  className?: string;
};

/** Tarjeta de cifra grande con etiqueta. */
export function Indicador({
  etiqueta,
  valor,
  detalle,
  simulado = true,
  textoSello = "Simulado",
  tono = "neutro",
  icono,
  className,
}: Props) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <p className="flex min-w-0 items-center gap-2 text-cuerpo-sm font-semibold text-texto-suave [&_svg]:size-4 [&_svg]:shrink-0">
          {icono}
          <span>{etiqueta}</span>
        </p>
        {simulado && (
          <span className="shrink-0 rounded-sm border border-dashed border-linea-fuerte px-1.5 py-0.5 text-nota leading-none text-texto-suave">
            {textoSello}
          </span>
        )}
      </div>
      <p className={cn("cifras font-display text-cifra font-semibold", TONO_CIFRA[tono])}>{valor}</p>
      {detalle && <p className="text-nota text-texto-suave">{detalle}</p>}
    </div>
  );
}
