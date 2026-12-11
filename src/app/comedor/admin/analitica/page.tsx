import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminAnalitica } from "@/comedor/ui/pantallas/PantallaAdminAnalitica";

export const metadata: Metadata = { title: "Analítica" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts
  return (
    <PantallaSiVisible ruta="/comedor/admin/analitica/">
      <PantallaAdminAnalitica />
    </PantallaSiVisible>
  );
}
