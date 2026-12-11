import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminIndicadores } from "@/burra/ui/pantallas/PantallaAdminIndicadores";

export const metadata: Metadata = { title: "Indicadores" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts
  return (
    <PantallaSiVisible ruta="/burra/admin/indicadores/">
      <PantallaAdminIndicadores />
    </PantallaSiVisible>
  );
}
