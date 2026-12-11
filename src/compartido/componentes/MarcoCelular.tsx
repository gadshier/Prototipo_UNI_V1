import type { ReactNode } from "react";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  children: ReactNode;
  className?: string;
};

/**
 * Vista de celular. En un celular ocupa toda la pantalla; en escritorio se
 * muestra centrada como un equipo de 390 px de ancho.
 *
 * - El contenido es un contenedor `@container`: usa `@sm:`/`@md:` (no `md:`),
 *   porque en escritorio el ancho de la ventana no es el de la vista.
 * - En escritorio el marco crea su propio contexto: un hijo `fixed` queda
 *   dentro del marco. Para barras inferiores, mejor `sticky bottom-0`.
 */
export function MarcoCelular({ children, className }: Props) {
  return (
    <div className="flex flex-1 justify-center md:items-start md:bg-hundida md:px-6 md:py-8">
      <div
        className={cn(
          "relative flex w-full flex-col bg-fondo",
          "md:h-[min(844px,calc(100dvh-var(--alto-rotulo)-9rem))] md:w-[390px] md:overflow-hidden",
          "md:rounded-[2.75rem] md:border md:border-linea-fuerte md:shadow-3 md:[transform:translateZ(0)]",
        )}
      >
        <div
          className={cn(
            "@container flex min-h-0 flex-1 flex-col md:overflow-y-auto md:overscroll-contain",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
