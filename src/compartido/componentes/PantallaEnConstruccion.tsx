import { Hammer } from "lucide-react";
import { EstadoVacio } from "./EstadoVacio";

type Props = { nombre: string };

/** Marcador temporal de las pantallas que aún no se construyen. */
export function PantallaEnConstruccion({ nombre }: Props) {
  return (
    <div className="flex flex-1 flex-col justify-center p-4">
      <EstadoVacio icono={<Hammer />} titulo="Pantalla en construcción" descripcion={nombre} />
    </div>
  );
}
