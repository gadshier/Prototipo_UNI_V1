"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { soloVisibles } from "@/compartido/rutasVisibles";
import { cn } from "@/compartido/utilidades/cn";
import { rutaActiva } from "./rutas";

export type Rol = {
  id: string;
  etiqueta: string;
  /** Ruta de entrada del rol, con barra final (p. ej. «/comedor/operador/»). */
  ruta: string;
};

type Props = {
  roles: readonly Rol[];
  className?: string;
};

/**
 * Control segmentado para cambiar de rol sin contraseñas. Es navegación:
 * cambiar de rol no reinicia el estado de la demo. Solo muestra los roles cuya
 * ruta está activada en `src/compartido/rutasVisibles.ts`.
 */
export function SelectorRol({ roles: todos, className }: Props) {
  const roles = soloVisibles(todos);
  const actual = usePathname() ?? "/";
  const activa = rutaActiva(
    actual,
    roles.map((r) => r.ruta),
  );

  return (
    <nav aria-label="Cambiar de rol" className={cn("min-w-0", className)}>
      <ul className="flex items-center gap-1 rounded-control bg-hundida p-1">
        {roles.map((rol) => {
          const esActivo = rol.ruta === activa;
          return (
            <li key={rol.id} className="min-w-0 flex-1">
              <Link
                href={rol.ruta}
                aria-current={esActivo ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center justify-center truncate rounded-[calc(var(--radio-control)-4px)] px-3 text-cuerpo-sm",
                  "transition-[background-color,color,box-shadow] duration-150 ease-salida",
                  esActivo
                    ? "bg-superficie font-semibold text-acento shadow-1"
                    : "font-medium text-texto-suave hover:bg-superficie/60 hover:text-texto",
                )}
              >
                {rol.etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
