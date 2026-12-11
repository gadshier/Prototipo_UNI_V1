import type { Metadata } from "next";
import { PantallaConductor } from "@/burra/ui/pantallas/PantallaConductor";

export const metadata: Metadata = { title: "Conductor" };

export default function Pagina() {
  return <PantallaConductor />;
}
