import type { Metadata } from "next";
import Link from "next/link";
import { House, MapPinOff } from "lucide-react";
import { RotuloDemo } from "@/compartido/componentes/RotuloDemo";
import { buttonVariants } from "@/compartido/ui/button";

export const metadata: Metadata = { title: "Página no encontrada" };

/** 404 propio, con salida a la portada (PLAN_DEMO_SIN_FALLOS §2). */
export default function NoEncontrada() {
  return (
    <div className="flex min-h-dvh flex-col pt-[var(--alto-rotulo)]">
      <RotuloDemo texto="Prototipos de demostración — datos simulados, no oficiales" />
      <main className="flex flex-1 items-center justify-center bg-fondo px-4 py-12">
        <div className="flex w-full max-w-lg flex-col gap-6 rounded-tarjeta border border-t-[3px] border-linea border-t-acento bg-superficie p-6 shadow-1 md:p-8">
          <div className="flex flex-col gap-3">
            <span aria-hidden className="grid size-12 place-items-center rounded-full bg-hundida text-texto-suave">
              <MapPinOff className="size-6" strokeWidth={1.75} />
            </span>
            <h1 className="font-display text-titulo font-bold text-texto">Esta página no existe en la demo</h1>
            <p className="text-cuerpo text-texto-suave">
              Puede que la dirección esté mal escrita. Desde la portada puedes abrir el Comedor UNI o La Burra UNI.
            </p>
          </div>
          <Link href="/" className={buttonVariants({ size: "lg", className: "self-start" })}>
            <House aria-hidden />
            Volver a la portada
          </Link>
        </div>
      </main>
    </div>
  );
}
