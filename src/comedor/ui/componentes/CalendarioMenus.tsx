"use client";

import type { CeldaMenu, SemanaMenus } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { cn } from "@/compartido/utilidades/cn";
import { NOMBRES_TIPO } from "./etiquetas";
import { CHIP_MENU, FILETE_MENU } from "./etiquetasGestion";

type Props = {
  semana: SemanaMenus;
  alAbrir: (celda: CeldaMenu) => void;
};

const HORARIO: Record<string, string> = { DESAYUNO: "06:00", ALMUERZO: "12:00", CENA: "17:30" };

function Celda({ celda, dia, alAbrir }: { celda: CeldaMenu; dia: string; alAbrir: (c: CeldaMenu) => void }) {
  const chip = CHIP_MENU[celda.estado];
  const servido = celda.estado === "SERVIDO";
  return (
    <button
      type="button"
      onClick={() => alAbrir(celda)}
      aria-haspopup="dialog"
      aria-label={`${NOMBRES_TIPO[celda.tipo]} del ${dia}: ${celda.platos.principal}. ${chip.texto}. ${servido ? "Ver" : "Editar"}`}
      data-celda-menu={`${celda.fecha}|${celda.tipo}`}
      className={cn(
        "flex min-h-32 w-full flex-col items-start gap-2 rounded-control border border-l-4 border-linea p-3 text-left transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento",
        servido ? "bg-fondo hover:bg-hundida" : "bg-superficie hover:bg-acento-suave",
        FILETE_MENU[celda.estado],
      )}
    >
      <ChipEstado tono={chip.tono} texto={chip.texto} icono={chip.icono} className={chip.clase} />
      <span className={cn("text-cuerpo-sm font-semibold", servido ? "text-texto-suave" : "text-texto")}>
        {celda.platos.principal}
      </span>
      <span className="mt-auto text-nota text-texto-suave">{celda.nota}</span>
    </button>
  );
}

/** Calendario de lunes a sábado: una fila por servicio (desayuno, almuerzo y cena). */
export function CalendarioMenus({ semana, alAbrir }: Props) {
  const etiquetaDia = (fecha: string) => {
    const d = semana.dias.find((x) => x.fecha === fecha);
    return d ? `${d.nombre} ${d.corta}` : fecha;
  };
  return (
    <div className="overflow-x-auto" role="region" aria-label={semana.titulo} tabIndex={0}>
      <div className="grid min-w-[960px] grid-cols-[6.5rem_repeat(6,minmax(0,1fr))] gap-2">
        <div aria-hidden />
        {semana.dias.map((d) => (
          <div
            key={d.fecha}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-control py-2",
              d.esHoy ? "bg-acento-suave text-acento-fuerte" : "text-texto-suave",
            )}
          >
            <span className="text-nota font-semibold capitalize">{d.nombre}</span>
            <span className={cn("cifras font-display text-subtitulo font-semibold", d.esHoy ? "text-acento" : "text-texto")}>
              {d.corta}
            </span>
            {d.esHoy && <span className="text-nota font-semibold">Hoy</span>}
          </div>
        ))}

        {semana.filas.map((fila) => (
          <div key={fila.tipo} className="contents">
            <div className="flex flex-col justify-center gap-0.5 pr-2">
              <span className="font-semibold text-texto">{NOMBRES_TIPO[fila.tipo]}</span>
              <span className="cifras text-nota text-texto-suave">Desde {HORARIO[fila.tipo]}</span>
            </div>
            {fila.celdas.map((c) => (
              <Celda key={c.fecha} celda={c} dia={etiquetaDia(c.fecha)} alAbrir={alAbrir} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
