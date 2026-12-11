import type { Metadata } from "next";
import { PantallaOperador } from "@/comedor/ui/pantallas/PantallaOperador";

export const metadata: Metadata = { title: "Operador" };

export default function Pagina() {
  return <PantallaOperador />;
}
