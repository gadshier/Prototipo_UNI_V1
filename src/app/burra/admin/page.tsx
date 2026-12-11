import type { Metadata } from "next";
import { PantallaAdmin } from "@/burra/ui/pantallas/PantallaAdmin";

export const metadata: Metadata = { title: "Centro de control" };

export default function Pagina() {
  return <PantallaAdmin />;
}
