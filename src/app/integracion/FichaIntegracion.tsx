import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { CabeceraPortal } from "@/compartido/componentes/CabeceraPortal";
import { RotuloDemo } from "@/compartido/componentes/RotuloDemo";
import { buttonVariants } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";
import type { FichaIntegracionDatos } from "./datos";

type Props = {
  ficha: FichaIntegracionDatos;
  vistaMuestra: ReactNode;
};

/** Vista de muestra con acceso al sistema oficial correspondiente. */
export function FichaIntegracion({ ficha, vistaMuestra }: Props) {
  return (
    <div className="flex min-h-dvh flex-col pt-[var(--alto-rotulo)]">
      <RotuloDemo texto="Prototipos de demostración — datos simulados, no oficiales" />

      <CabeceraPortal mostrarVolver />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-10 md:px-8">
        <h1 className="font-display text-titulo-xl font-bold text-texto">{ficha.titulo}</h1>

        <section
          aria-labelledby="vista-muestra-titulo"
          className="flex flex-col gap-5 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 md:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="vista-muestra-titulo" className="font-display text-titulo font-bold text-texto">
                Vista de muestra
              </h2>
              <span className="inline-flex items-center rounded-sm border border-oro bg-oro-suave px-2.5 py-0.5 text-nota font-semibold text-texto">
                Datos simulados · no es la pantalla real del sistema
              </span>
            </div>
            <a
              href={ficha.urlExterna}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "default", size: "default" }), "w-full sm:w-auto")}
            >
              Ir al sitio oficial
              <ExternalLink aria-hidden className="size-4" strokeWidth={1.75} />
            </a>
          </div>

          {vistaMuestra}
        </section>
      </main>
    </div>
  );
}
