import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminEspera } from "@/comedor/ui/pantallas/PantallaAdminEspera";

export const metadata: Metadata = { title: "Lista de espera" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts
  return (
    <PantallaSiVisible ruta="/comedor/admin/espera/">
      <PantallaAdminEspera />
    </PantallaSiVisible>
  );
}
