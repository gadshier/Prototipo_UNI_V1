import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoAdmin } from "../componentes/ContenidoAdmin";

/** Centro de control de administración (escritorio). */
export function PantallaAdmin() {
  return (
    <ConAlmacenListo>
      <ContenidoAdmin />
    </ConAlmacenListo>
  );
}
