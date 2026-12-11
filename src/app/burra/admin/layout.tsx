import { ChartColumn, LayoutDashboard, Wrench } from "lucide-react";
import { MarcoPanel, type EnlacePanel } from "@/compartido/componentes/MarcoPanel";
import { soloVisibles } from "@/compartido/rutasVisibles";

// Solo se enlazan las pantallas activadas en src/compartido/rutasVisibles.ts.
const NAVEGACION: EnlacePanel[] = soloVisibles([
  { etiqueta: "Centro de control", ruta: "/burra/admin/", icono: <LayoutDashboard /> },
  { etiqueta: "Flota y mantenimiento", ruta: "/burra/admin/flota/", icono: <Wrench /> },
  { etiqueta: "Indicadores", ruta: "/burra/admin/indicadores/", icono: <ChartColumn /> },
]);

export default function LayoutAdminBurra({ children }: LayoutProps<"/burra/admin">) {
  return (
    <MarcoPanel titulo="Transporte" navegacion={NAVEGACION} pie="Flota, trazados e indicadores simulados.">
      {children}
    </MarcoPanel>
  );
}
