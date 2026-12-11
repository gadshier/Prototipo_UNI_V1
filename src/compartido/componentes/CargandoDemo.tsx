import { LoaderCircle } from "lucide-react";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  /** Texto visible. Por defecto «Cargando demo…». */
  texto?: string;
  className?: string;
};

/**
 * Estado de carga mientras se recupera la demo guardada en el navegador.
 * Uso en una pantalla:
 *
 *   const listo = useAlmacenSincronizado(almacen);
 *   if (!listo) return <CargandoDemo />;
 *
 * Aparece tras 300 ms: si el estado se recupera al instante, no destella.
 */
export function CargandoDemo({ texto = "Cargando demo…", className }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex flex-1 items-center justify-center px-4 py-16", className)}
    >
      <p className="aparecer-retrasado flex items-center gap-2 text-cuerpo text-texto-suave">
        <LoaderCircle aria-hidden className="size-5 shrink-0 text-acento motion-safe:animate-spin" strokeWidth={1.75} />
        {texto}
      </p>
    </div>
  );
}
