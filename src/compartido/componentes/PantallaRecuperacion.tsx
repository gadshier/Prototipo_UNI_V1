"use client";

import { House, LifeBuoy, RotateCcw } from "lucide-react";
import { reiniciarYRecargar } from "@/compartido/estado/reinicioDemo";
import { Button, buttonVariants } from "@/compartido/ui/button";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  /** Solo para pruebas: qué hace «Reiniciar demo» (por defecto borra lo guardado y recarga la portada). */
  alReiniciar?: () => void;
  className?: string;
};

/**
 * Pantalla de recuperación ante un error inesperado (PLAN_DEMO_SIN_FALLOS §1.2):
 * nunca una pantalla en blanco. «Reiniciar demo» borra lo guardado de las dos
 * apps (`uni-*`) y recarga la portada; «Volver a la portada» recarga sin borrar.
 * Ambas hacen recarga completa: el estado en memoria puede ser el que falló.
 */
export function PantallaRecuperacion({ alReiniciar = () => reiniciarYRecargar("/"), className }: Props) {
  return (
    <div
      role="alert"
      className={cn("flex min-h-dvh flex-1 items-center justify-center bg-fondo px-4 py-12", className)}
    >
      <div className="flex w-full max-w-lg flex-col gap-6 rounded-tarjeta border border-t-[3px] border-linea border-t-acento bg-superficie p-6 shadow-1 md:p-8">
        <div className="flex flex-col gap-3">
          <span aria-hidden className="grid size-12 place-items-center rounded-full bg-acento-suave text-acento">
            <LifeBuoy className="size-6" strokeWidth={1.75} />
          </span>
          <h1 className="font-display text-titulo font-bold text-texto">
            Algo no salió como se esperaba en la demostración
          </h1>
          <p className="text-cuerpo text-texto-suave">
            Son datos simulados: no se perdió nada real. Reinicia la demo para volver al inicio y continuar con la
            presentación.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" size="lg" onClick={() => alReiniciar()}>
            <RotateCcw aria-hidden />
            Reiniciar demo
          </Button>
          {/* Recarga completa a propósito (no <Link>): el estado en memoria puede ser el que falló. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <House aria-hidden />
            Volver a la portada
          </a>
        </div>
        <p className="text-nota text-texto-suave">Prototipo — no oficial. Ningún dato corresponde a personas reales.</p>
      </div>
    </div>
  );
}
