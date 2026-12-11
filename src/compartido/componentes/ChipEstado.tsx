import { CircleAlert, CircleCheck, CircleDot, CircleOff, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/compartido/utilidades/cn";

export type TonoEstado = "verde" | "ambar" | "rojo" | "gris" | "acento";

const ESTILO: Record<TonoEstado, string> = {
  verde: "bg-verde-suave text-verde-texto border-verde-borde",
  ambar: "bg-ambar-suave text-ambar-texto border-ambar-borde",
  rojo: "bg-rojo-suave text-rojo-texto border-rojo-borde",
  gris: "bg-gris-suave text-gris-texto border-gris-borde",
  acento: "bg-acento-suave text-acento-fuerte border-acento-borde",
};

/** Icono por defecto de cada tono: el color nunca es la única señal. */
export const ICONO_POR_TONO: Record<TonoEstado, LucideIcon> = {
  verde: CircleCheck,
  ambar: TriangleAlert,
  rojo: CircleAlert,
  gris: CircleOff,
  acento: CircleDot,
};

type Props = {
  tono: TonoEstado;
  /** Texto visible obligatorio («En ruta», «Sin cupo», «Sin señal»…). */
  texto: string;
  /** Icono propio; si no se da, se usa el del tono. */
  icono?: LucideIcon;
  tamano?: "normal" | "grande";
  className?: string;
};

/** Etiqueta de estado: color + icono + texto. */
export function ChipEstado({ tono, texto, icono, tamano = "normal", className }: Props) {
  const Icono = icono ?? ICONO_POR_TONO[tono];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-sm border font-semibold whitespace-nowrap",
        tamano === "grande" ? "h-10 px-3 text-cuerpo" : "h-6 px-2 text-nota",
        ESTILO[tono],
        className,
      )}
    >
      <Icono aria-hidden className={tamano === "grande" ? "size-5" : "size-3.5"} strokeWidth={2.25} />
      {texto}
    </span>
  );
}
