import { plural } from "./plural";
import { ATENCION_CONVENCIONAL_VISIBLE } from "./interruptores";
import { filasEntregas } from "./vistaCanales";
import {
  formatearHora,
  type Contadores,
  type Turno,
} from "@/comedor/aplicacion";

type Props = {
  contadores: Contadores;
  ocupaciones: { turno: Turno; ocupacion: number; libres: number; lleno: boolean }[];
};

/** Comparativa de entregas (digital, convencional, para llevar) y ocupación por turno. */
export function ComparativaEntregas({ contadores, ocupaciones }: Props) {
  const filas = filasEntregas(contadores);

  return (
    <section className="flex flex-col gap-5 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-col gap-1">
        <h2 className="titulo-seccion text-subtitulo text-texto">
          {ATENCION_CONVENCIONAL_VISIBLE ? "Canales y modalidad" : "Modalidad"}
        </h2>
        <p className="text-nota text-texto-suave">
          Comer en salón y para llevar descuentan del mismo total. Datos simulados.
        </p>
      </div>

      <div className="flex flex-col gap-3.5">
        {filas.map((fila) => (
          <div key={fila.etiqueta} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-cuerpo-sm">
              <span className="font-medium text-texto">{fila.etiqueta}</span>
              <span className="cifras font-semibold text-texto">
                {contadores.entregadas === 0 ? "0" : `${fila.valor} (${fila.porcentaje}%)`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-hundida">
              <div
                className={`h-full rounded-sm ${fila.barra}`}
                style={{ width: `${contadores.entregadas === 0 ? 0 : fila.porcentaje}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-linea pt-4">
        <h3 className="text-cuerpo-sm font-semibold text-texto">Ocupación por turno</h3>
        <div className="flex flex-col gap-2">
          {ocupaciones.map(({ turno, ocupacion, libres, lleno }) => (
            <div
              key={turno.id}
              className="flex items-center justify-between gap-2 rounded-control bg-hundida px-3 py-2 text-nota"
            >
              <span className="cifras font-semibold text-texto">
                {formatearHora(turno.inicio)} – {formatearHora(turno.fin)}
              </span>
              <span className="cifras text-texto-suave">
                {ocupacion}/{turno.capacidad} · {lleno ? "Lleno" : plural(libres, "libre", "libres")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
