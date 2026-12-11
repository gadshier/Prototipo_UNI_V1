import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoOperador } from "../componentes/ContenidoOperador";

/** Terminal de puerta para el operador (tableta). */
export function PantallaOperador() {
  return (
    <ConAlmacenListo>
      <ContenidoOperador />
    </ConAlmacenListo>
  );
}
