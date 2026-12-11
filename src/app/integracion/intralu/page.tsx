import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { FichaIntegracion } from "../FichaIntegracion";
import { VistaMuestraIntralu } from "../VistaMuestraIntralu";
import { FICHAS_INTEGRACION } from "../datos";

export const metadata: Metadata = {
  title: "Portal del alumno (INTRALU)",
};

export default function PaginaIntralu() {
  return (
    <PantallaSiVisible ruta="/integracion/intralu/">
      <FichaIntegracion ficha={FICHAS_INTEGRACION.intralu} vistaMuestra={<VistaMuestraIntralu />} />
    </PantallaSiVisible>
  );
}
