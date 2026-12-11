import type { ReactNode } from "react";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  children: ReactNode;
  className?: string;
};

/**
 * Vista de tableta (terminal del operador). Centrada, hasta 1180 px de ancho,
 * con márgenes cómodos para uso táctil. El contenido es `@container`.
 */
export function MarcoTableta({ children, className }: Props) {
  return (
    <div className="flex flex-1 justify-center px-4 py-4 md:px-8 md:py-6">
      <div className={cn("@container flex w-full max-w-[1180px] flex-1 flex-col", className)}>{children}</div>
    </div>
  );
}
