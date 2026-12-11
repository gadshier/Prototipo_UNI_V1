import type { Metadata } from "next";
import { BarraApp } from "@/compartido/componentes/BarraApp";
import { RotuloDemo } from "@/compartido/componentes/RotuloDemo";
import type { Rol } from "@/compartido/componentes/SelectorRol";
import { AccionesBarra } from "@/comedor/ui/AccionesBarra";

export const metadata: Metadata = {
  title: { default: "Comedor UNI", template: "%s · Comedor UNI (prototipo)" },
};

const ROLES: Rol[] = [
  { id: "estudiante", etiqueta: "Estudiante", ruta: "/comedor/estudiante/" },
  { id: "operador", etiqueta: "Operador", ruta: "/comedor/operador/" },
  { id: "admin", etiqueta: "Administrador", ruta: "/comedor/admin/" },
];

export default function LayoutComedor({ children }: LayoutProps<"/comedor">) {
  return (
    <div className="flex min-h-dvh flex-col pt-[var(--alto-rotulo)]">
      <RotuloDemo texto="DEMO — datos simulados, sin reservas reales" />
      <BarraApp marca="Comedor UNI" rutaInicio="/comedor/estudiante/" roles={ROLES} acciones={<AccionesBarra />} />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
