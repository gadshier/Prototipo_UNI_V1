import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoAdminCupos } from "../componentes/ContenidoAdminCupos";

/** Gestión de servicios, turnos y capacidad para administración (escritorio). */
export function PantallaAdminCupos() {
  return (
    <ConAlmacenListo>
      <ContenidoAdminCupos />
    </ConAlmacenListo>
  );
}
