import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type Props = {
  /** Muestra el enlace «Volver al portal» en la cabecera (para subpáginas del portal). */
  mostrarVolver?: boolean;
  /** Contenido opcional del encabezado en la portada (título y bajada). */
  children?: ReactNode;
};

/**
 * Cabecera granate del portal único (portada y fichas de integración).
 * Banda granate: el único bloque de color de la pantalla.
 */
export function CabeceraPortal({ mostrarVolver = false, children }: Props) {
  return (
    <header className="border-b-4 border-oro bg-acento text-sobre-acento">
      <div
        className={
          children
            ? "mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pt-5 pb-7 md:px-8 md:pt-6"
            : "mx-auto flex w-full max-w-6xl flex-col px-4 py-4 md:px-8"
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="titulo-seccion text-subtitulo leading-tight">Portal UNI</p>
            <p className="text-nota text-oro">Portal del estudiante · prototipo</p>
          </div>
          {mostrarVolver && (
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-control border border-oro/50 px-3 text-cuerpo-sm font-semibold text-sobre-acento transition-colors duration-150 hover:bg-acento-fuerte"
            >
              <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
              Volver al portal
            </Link>
          )}
        </div>
        {children}
      </div>
    </header>
  );
}
