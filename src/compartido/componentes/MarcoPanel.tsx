"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { soloVisibles } from "@/compartido/rutasVisibles";
import { cn } from "@/compartido/utilidades/cn";
import { rutaActiva } from "./rutas";

export type EnlacePanel = {
  etiqueta: string;
  /** Ruta con barra final. */
  ruta: string;
  /** Icono ya renderizado, p. ej. `<LayoutDashboard />`. */
  icono?: ReactNode;
  /** Texto pequeño a la derecha (p. ej. «P2»). */
  nota?: string;
};

type Props = {
  titulo: string;
  navegacion: readonly EnlacePanel[];
  /** Contenido al pie de la barra lateral (p. ej. una nota). */
  pie?: ReactNode;
  children: ReactNode;
};

/**
 * Marco de administración: barra lateral + contenido. En celular, la barra pasa arriba.
 * Solo enlaza las pantallas activadas en `src/compartido/rutasVisibles.ts`.
 */
export function MarcoPanel({ titulo, navegacion: todas, pie, children }: Props) {
  const navegacion = soloVisibles(todas);
  const actual = usePathname() ?? "/";
  const activa = rutaActiva(
    actual,
    navegacion.map((e) => e.ruta),
  );

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      {/* La barra se estira a todo el alto de la fila (fondo y borde llegan al pie en
          pantallas altas y al desplazarse); lo que se queda fijo es su contenido. */}
      <aside className="border-b border-linea bg-superficie lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-4 px-3 py-3 lg:sticky lg:top-[calc(var(--alto-rotulo)+var(--alto-barra))] lg:h-[calc(100dvh-var(--alto-rotulo)-var(--alto-barra))] lg:py-6">
          <p className="titulo-seccion hidden px-3 text-cuerpo text-texto-suave lg:block">{titulo}</p>
          {/* En celular los enlaces pasan a otra fila en vez de salirse por la derecha. */}
          <nav aria-label={titulo}>
            <ul className="flex flex-wrap gap-1 lg:flex-col lg:flex-nowrap">
              {navegacion.map((enlace) => {
                const esActivo = enlace.ruta === activa;
                return (
                  <li key={enlace.ruta} className="shrink-0">
                    <Link
                      href={enlace.ruta}
                      aria-current={esActivo ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-control px-3 text-cuerpo-sm font-medium whitespace-nowrap",
                        "transition-[background-color,color] duration-150 ease-salida [&_svg]:size-[18px] [&_svg]:shrink-0",
                        esActivo
                          ? "bg-acento-suave font-semibold text-acento-fuerte lg:shadow-[inset_3px_0_0_var(--acento)]"
                          : "text-texto-suave hover:bg-hundida hover:text-texto",
                      )}
                    >
                      {enlace.icono}
                      <span className="flex-1">{enlace.etiqueta}</span>
                      {enlace.nota && <span className="text-nota text-texto-suave">{enlace.nota}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {pie && <div className="mt-auto hidden px-3 text-nota text-texto-suave lg:block">{pie}</div>}
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-4 py-6 md:px-8 lg:py-8">{children}</div>
    </div>
  );
}
