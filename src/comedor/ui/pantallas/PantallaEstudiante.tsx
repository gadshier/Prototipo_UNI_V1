import { ConAlmacenListo } from "../componentes/ConAlmacenListo";
import { ContenidoEstudiante } from "../componentes/ContenidoEstudiante";

/** Pantalla del estudiante (celular): inicio y menú, reservar, mi reserva. */
export function PantallaEstudiante() {
  return (
    <ConAlmacenListo>
      <ContenidoEstudiante />
    </ConAlmacenListo>
  );
}
