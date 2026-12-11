import Link from "next/link";
import type { ReactNode } from "react";
import { SelectorRol, type Rol } from "./SelectorRol";

type Props = {
  /** Marca en texto: «Comedor UNI» o «La Burra UNI». */
  marca: string;
  /** Ruta de inicio de la app (la marca enlaza aquí). */
  rutaInicio: string;
  roles: readonly Rol[];
  /** Acciones a la derecha (p. ej. «Reiniciar demo»). */
  acciones?: ReactNode;
};

/**
 * Barra superior de cada app: marca, nota de prototipo, selector de rol y acciones.
 * Superficie blanca con filete granate arriba (como la cabecera de los sistemas
 * de la UNI, pero sin gastar la banda granate, que queda para la portada).
 * En una fila desde `lg`; debajo, el selector de rol pasa a su propia fila.
 */
export function BarraApp({ marca, rutaInicio, roles, acciones }: Props) {
  return (
    <header className="sticky top-[var(--alto-rotulo)] z-40 border-t-[3px] border-b border-t-acento border-b-linea bg-superficie lg:h-[var(--alto-barra)]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 md:px-6 lg:h-full lg:flex-nowrap lg:py-0">
        <Link href={rutaInicio} className="flex min-h-11 shrink-0 flex-col justify-center rounded-control">
          <span className="titulo-seccion text-subtitulo leading-tight text-acento">{marca}</span>
          <span className="text-nota text-texto-suave">Prototipo — no oficial</span>
        </Link>
        <div className="ml-auto flex items-center gap-2 lg:order-last">
          {acciones}
          <Link
            href="/"
            className="flex h-11 items-center rounded-control px-3 text-cuerpo-sm text-texto-suave transition-colors duration-150 hover:bg-hundida hover:text-texto"
          >
            Portal
          </Link>
        </div>
        <SelectorRol roles={roles} className="w-full lg:ml-auto lg:w-auto lg:min-w-[24rem]" />
      </div>
    </header>
  );
}
