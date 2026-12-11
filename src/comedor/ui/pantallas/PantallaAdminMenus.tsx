import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoAdminMenus } from "../componentes/ContenidoAdminMenus";

/** Añadido A2. Menús por fecha: calendario semanal de lunes a sábado (escritorio). */
export function PantallaAdminMenus() {
  return (
    <ConAlmacenListo>
      <ContenidoAdminMenus />
    </ConAlmacenListo>
  );
}
