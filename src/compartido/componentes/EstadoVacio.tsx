import type { ReactNode } from "react";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  /** Icono ya renderizado, p. ej. `<Inbox />`. */
  icono?: ReactNode;
  titulo: string;
  descripcion?: string;
  /** Acción sugerida (normalmente un `<Button>`). */
  accion?: ReactNode;
  className?: string;
};

/** Estado vacío: dice qué pasa y qué se puede hacer. Nunca una caja en blanco. */
export function EstadoVacio({ icono, titulo, descripcion, accion, className }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-tarjeta border border-dashed border-linea px-6 py-10 text-center",
        className,
      )}
    >
      {icono && (
        <div aria-hidden className="grid size-12 place-items-center rounded-full bg-hundida text-texto-suave [&_svg]:size-6">
          {icono}
        </div>
      )}
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-cuerpo font-semibold text-texto">{titulo}</p>
        {descripcion && <p className="text-cuerpo-sm text-texto-suave">{descripcion}</p>}
      </div>
      {accion && <div className="pt-1">{accion}</div>}
    </div>
  );
}
