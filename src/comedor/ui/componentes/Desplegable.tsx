"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/compartido/utilidades/cn";

type Props = {
  /** Texto del botón que abre y cierra la sección. */
  titulo: ReactNode;
  /** Texto breve a la derecha del título (p. ej. «12 registros»). */
  resumen?: ReactNode;
  /** Abierta al cargar. Por defecto, cerrada. */
  abiertaAlInicio?: boolean;
  /** Clases del contenedor del contenido (p. ej. alto máximo con desplazamiento). */
  claseCuerpo?: string;
  /** Rótulo accesible del contenido desplazable, si lo tiene. */
  etiquetaCuerpo?: string;
  /** Estilo del título: sección de tarjeta o rótulo pequeño dentro de una tarjeta. */
  variante?: "seccion" | "nota";
  /** Si el título es un encabezado de la página, el botón va dentro de ese nivel (patrón acordeón). */
  encabezado?: "h2" | "h3";
  children: ReactNode;
};

/**
 * Sección desplegable del Comedor: un botón con `aria-expanded` que muestra u oculta el contenido.
 * Cerrada al inicio salvo que se pida lo contrario.
 */
export function Desplegable({
  titulo,
  resumen,
  abiertaAlInicio = false,
  claseCuerpo,
  etiquetaCuerpo,
  variante = "seccion",
  encabezado,
  children,
}: Props) {
  const [abierta, setAbierta] = useState(abiertaAlInicio);
  const idCuerpo = useId();
  const desplazable = Boolean(claseCuerpo?.includes("overflow-y-auto"));

  const boton = (
      <button
        type="button"
        aria-expanded={abierta}
        // Solo apunta al cuerpo cuando existe (abierto).
        aria-controls={abierta ? idCuerpo : undefined}
        onClick={() => setAbierta((v) => !v)}
        // 44 px de alto en todas las variantes: objetivo táctil mínimo en el celular.
        className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-control text-left transition-colors duration-150 hover:text-acento focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
      >
        <span
          className={cn(
            variante === "seccion"
              ? "titulo-seccion text-subtitulo text-texto group-hover:text-acento"
              : "text-nota font-semibold text-texto-suave group-hover:text-acento",
          )}
        >
          {titulo}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {resumen && <span className="cifras text-nota text-texto-suave">{resumen}</span>}
          <ChevronDown
            aria-hidden
            className={cn("size-4 text-texto-suave transition-transform duration-150", abierta && "rotate-180")}
            strokeWidth={1.75}
          />
        </span>
      </button>
  );
  const Encabezado = encabezado;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {Encabezado ? <Encabezado className="m-0">{boton}</Encabezado> : boton}
      {abierta && (
        <div
          id={idCuerpo}
          className={cn("min-w-0", claseCuerpo)}
          {...(desplazable ? { tabIndex: 0, role: "region", "aria-label": etiquetaCuerpo } : {})}
        >
          {children}
        </div>
      )}
    </div>
  );
}
