import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminCupos } from "@/comedor/ui/pantallas/PantallaAdminCupos";

export const metadata: Metadata = { title: "Servicios y cupos" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts
  return (
    <PantallaSiVisible ruta="/comedor/admin/cupos/">
      <PantallaAdminCupos />
    </PantallaSiVisible>
  );
}
