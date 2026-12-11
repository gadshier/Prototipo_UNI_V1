import { CalendarClock, CalendarDays, ChartColumn, LayoutDashboard, ListOrdered, UserX } from "lucide-react";
import { MarcoPanel, type EnlacePanel } from "@/compartido/componentes/MarcoPanel";
import { soloVisibles } from "@/compartido/rutasVisibles";

// Solo se enlazan las pantallas activadas en src/compartido/rutasVisibles.ts.
const NAVEGACION: EnlacePanel[] = soloVisibles([
  { etiqueta: "Centro de control", ruta: "/comedor/admin/", icono: <LayoutDashboard /> },
  { etiqueta: "Servicios y cupos", ruta: "/comedor/admin/cupos/", icono: <CalendarClock /> },
  { etiqueta: "Espera y liberadas", ruta: "/comedor/admin/espera/", icono: <ListOrdered /> },
  { etiqueta: "Analítica", ruta: "/comedor/admin/analitica/", icono: <ChartColumn /> },
  // Añadido A2
  { etiqueta: "Menús por fecha", ruta: "/comedor/admin/menus/", icono: <CalendarDays /> },
  { etiqueta: "No recogidos", ruta: "/comedor/admin/no-recogidos/", icono: <UserX /> },
]);

export default function LayoutAdminComedor({ children }: LayoutProps<"/comedor/admin">) {
  return (
    <MarcoPanel titulo="Administración" navegacion={NAVEGACION} pie="Cifras de demostración. Ninguna reserva es real.">
      {children}
    </MarcoPanel>
  );
}
