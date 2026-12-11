import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoAdminEspera } from "../componentes/ContenidoAdminEspera";

/** Gestión de lista de espera, vencimientos y raciones liberadas para administración. */
export function PantallaAdminEspera() {
  return (
    <ConAlmacenListo>
      <ContenidoAdminEspera />
    </ConAlmacenListo>
  );
}
