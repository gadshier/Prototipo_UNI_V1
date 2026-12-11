import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminMenus } from "@/comedor/ui/pantallas/PantallaAdminMenus";

export const metadata: Metadata = { title: "Menús por fecha" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts (añadido A2)
  return (
    <PantallaSiVisible ruta="/comedor/admin/menus/">
      <PantallaAdminMenus />
    </PantallaSiVisible>
  );
}
