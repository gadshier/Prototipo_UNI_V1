import type { Metadata } from "next";
import { BarraApp } from "@/compartido/componentes/BarraApp";
import { RotuloDemo } from "@/compartido/componentes/RotuloDemo";
import type { Rol } from "@/compartido/componentes/SelectorRol";
import { AccionesBarra } from "@/burra/ui/AccionesBarra";

export const metadata: Metadata = {
  title: { default: "La Burra UNI", template: "%s · La Burra UNI (prototipo)" },
};

const ROLES: Rol[] = [
  { id: "estudiante", etiqueta: "Estudiante", ruta: "/burra/estudiante/" },
  { id: "conductor", etiqueta: "Conductor", ruta: "/burra/conductor/" },
  { id: "transporte", etiqueta: "Transporte", ruta: "/burra/admin/" },
];

export default function LayoutBurra({ children }: LayoutProps<"/burra">) {
  return (
    <div className="flex min-h-dvh flex-col pt-[var(--alto-rotulo)]">
      <RotuloDemo texto="SIMULACIÓN — no es GPS en vivo" />
      <BarraApp marca="La Burra UNI" rutaInicio="/burra/estudiante/" roles={ROLES} acciones={<AccionesBarra />} />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
