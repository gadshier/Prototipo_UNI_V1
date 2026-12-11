import type { Metadata } from "next";
import { PantallaEstudiante } from "@/burra/ui/pantallas/PantallaEstudiante";

export const metadata: Metadata = { title: "Estudiante" };

export default function Pagina() {
  return <PantallaEstudiante />;
}
