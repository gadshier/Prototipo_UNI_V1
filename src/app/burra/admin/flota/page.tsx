import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { PantallaAdminFlota } from "@/burra/ui/pantallas/PantallaAdminFlota";

export const metadata: Metadata = { title: "Flota y mantenimiento" };

export default function Pagina() {
  // Oculta o visible según src/compartido/rutasVisibles.ts
  return (
    <PantallaSiVisible ruta="/burra/admin/flota/">
      <PantallaAdminFlota />
    </PantallaSiVisible>
  );
}
