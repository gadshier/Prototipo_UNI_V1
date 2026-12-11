import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminNoRecogidos } from "@/comedor/ui/pantallas/PantallaAdminNoRecogidos";

export const metadata: Metadata = { title: "No recogidos" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts (añadido A2)
  return (
    <PantallaSiVisible ruta="/comedor/admin/no-recogidos/">
      <PantallaAdminNoRecogidos />
    </PantallaSiVisible>
  );
}
