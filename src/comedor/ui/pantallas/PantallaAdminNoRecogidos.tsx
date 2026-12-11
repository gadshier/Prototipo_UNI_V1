import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoAdminNoRecogidos } from "../componentes/ContenidoAdminNoRecogidos";

/** Añadido A2. No recogidos: reservas que no se recogieron ni se cancelaron (escritorio). */
export function PantallaAdminNoRecogidos() {
  return (
    <ConAlmacenListo>
      <ContenidoAdminNoRecogidos />
    </ConAlmacenListo>
  );
}
