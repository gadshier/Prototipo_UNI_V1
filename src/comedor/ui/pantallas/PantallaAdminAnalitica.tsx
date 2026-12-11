import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoAdminAnalitica } from "../componentes/ContenidoAdminAnalitica";

/** Analítica ilustrativa para administración (escritorio). */
export function PantallaAdminAnalitica() {
  return (
    <ConAlmacenListo>
      <ContenidoAdminAnalitica />
    </ConAlmacenListo>
  );
}
