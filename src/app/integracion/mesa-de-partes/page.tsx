import type { Metadata } from "next";
import { PantallaSiVisible } from "@/compartido/componentes/PantallaSiVisible";
import { FichaIntegracion } from "../FichaIntegracion";
import { VistaMuestraMesaDePartes } from "../VistaMuestraMesaDePartes";
import { FICHAS_INTEGRACION } from "../datos";

export const metadata: Metadata = {
  title: "Mesa de Partes Virtual",
};

export default function PaginaMesaDePartes() {
  return (
    <PantallaSiVisible ruta="/integracion/mesa-de-partes/">
      <FichaIntegracion
        ficha={FICHAS_INTEGRACION.mesaDePartes}
        vistaMuestra={<VistaMuestraMesaDePartes urlOficial={FICHAS_INTEGRACION.mesaDePartes.urlExterna} />}
      />
    </PantallaSiVisible>
  );
}
