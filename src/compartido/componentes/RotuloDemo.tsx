import { FlaskConical } from "lucide-react";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  /** Texto exacto del rótulo, p. ej. «DEMO — datos simulados, sin reservas reales». */
  texto: string;
  className?: string;
};

/**
 * Franja fija en la parte superior de toda vista. Ocupa `--alto-rotulo`;
 * el layout reserva ese espacio con `pt-[var(--alto-rotulo)]`.
 */
export function RotuloDemo({ texto, className }: Props) {
  return (
    <div
      role="note"
      aria-label={texto}
      className={cn(
        "fixed inset-x-0 top-0 z-[60] flex h-[var(--alto-rotulo)] items-center justify-center gap-2 px-4",
        "border-b border-ambar-borde bg-ambar-suave text-nota font-semibold text-ambar-texto",
        className,
      )}
    >
      <FlaskConical aria-hidden className="size-3.5 shrink-0" strokeWidth={2} />
      <span className="truncate">{texto}</span>
    </div>
  );
}
