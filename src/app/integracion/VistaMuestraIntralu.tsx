import { ClipboardCheck, FileText } from "lucide-react";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { ACCESOS_INTRALU, ESTUDIANTE_MUESTRA } from "./datos";

const ICONOS_ACCESO: Record<string, typeof ClipboardCheck> = {
  matricula: ClipboardCheck,
  notas: FileText,
};

/**
 * Vista de muestra estática del Portal del alumno (INTRALU).
 * Presenta al alumno de ejemplo y las funciones confirmadas en fuentes primarias.
 */
export function VistaMuestraIntralu() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-control border border-linea bg-hundida p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <p className="text-nota text-texto-suave">Alumno de muestra</p>
          <p className="text-subtitulo font-semibold text-texto">
            {ESTUDIANTE_MUESTRA.nombre}{" "}
            <span className="cifras text-cuerpo-sm font-normal text-texto-suave">
              · Código UNI {ESTUDIANTE_MUESTRA.codigo}
            </span>
          </p>
        </div>
        <ChipEstado tono="verde" texto="Condición: alumno activo" />
      </div>

      <ul
        aria-label="Accesos del portal del alumno"
        className="divide-y divide-linea rounded-control border border-linea bg-superficie"
      >
        {ACCESOS_INTRALU.map(({ id, titulo, nota }) => {
          const Icono = ICONOS_ACCESO[id] ?? FileText;
          return (
            <li
              key={id}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <span className="flex items-center gap-2.5 text-cuerpo font-semibold text-texto">
                <Icono aria-hidden className="size-4 shrink-0 text-texto-suave" strokeWidth={1.75} />
                {titulo}
              </span>
              <span className="text-nota text-texto-suave">{nota}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
