"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  hoyReal,
  lunesDeSemana,
  plural,
  selectoresGestion,
  sumarDias,
  useComedor,
  type EstadoMenu,
  type Servicio,
} from "@/comedor/aplicacion";
import { Button } from "@/compartido/ui/button";
import { CalendarioMenus } from "./CalendarioMenus";
import { PLURAL_MENU } from "./etiquetasGestion";
import { VentanaEdicionMenu } from "./VentanaEdicionMenu";

const PASOS: { titulo: string; texto: string }[] = [
  { titulo: "Borrador", texto: "Nutrición escribe el menú" },
  { titulo: "Programado", texto: "Se publica el día anterior a las 18:00" },
  { titulo: "Publicado", texto: "Los estudiantes lo ven y reservan" },
  { titulo: "Servido", texto: "Queda en el histórico" },
];

const ORDEN: EstadoMenu[] = ["BORRADOR", "PROGRAMADO", "PUBLICADO", "SERVIDO"];

/** Añadido A2. Menús por fecha: calendario por semana con el estado de cada menú. */
export function ContenidoAdminMenus() {
  // La fecha real se lee una vez al montar (ya en el navegador, tras recuperar la demo).
  const [hoy] = useState(hoyReal);
  const lunesActual = lunesDeSemana(hoy);
  const [lunes, setLunes] = useState(lunesActual);
  const [abierta, setAbierta] = useState<{ fecha: string; tipo: Servicio["tipo"] } | null>(null);

  const semana = useComedor((e) => selectoresGestion.semanaMenus(e, lunes, hoy));
  const celda = abierta
    ? semana.filas.find((f) => f.tipo === abierta.tipo)?.celdas.find((c) => c.fecha === abierta.fecha) ?? null
    : null;
  const dia = celda ? semana.dias.find((d) => d.fecha === celda.fecha) : undefined;
  const resumen = ORDEN.filter((e) => semana.resumen[e] > 0)
    .map((e) => plural(semana.resumen[e], ...PLURAL_MENU[e]))
    .join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-display text-titulo-xl font-bold text-texto">Menús por fecha</h1>
        <p className="text-cuerpo-sm text-texto-suave">
          Escribe el menú, prográmalo y se publica solo el día anterior a las 18:00. Menús de ejemplo.
        </p>
      </header>

      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="Pasos de cada menú">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="flex flex-col gap-0.5 rounded-control border border-linea bg-superficie px-4 py-3">
            <span className="text-cuerpo-sm font-semibold text-texto">
              {i + 1}. {p.titulo}
            </span>
            <span className="text-nota text-texto-suave">{p.texto}</span>
          </li>
        ))}
      </ol>

      <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-subtitulo font-bold text-texto">{semana.titulo}</h2>
            <p className="cifras text-nota text-texto-suave">{resumen}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {lunes !== lunesActual && (
              <Button type="button" variant="ghost" onClick={() => setLunes(lunesActual)}>
                Esta semana
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setLunes((l) => sumarDias(l, -7))}>
              <ChevronLeft aria-hidden />
              Semana anterior
            </Button>
            <Button type="button" variant="outline" onClick={() => setLunes((l) => sumarDias(l, 7))}>
              Semana siguiente
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>

        <CalendarioMenus semana={semana} alAbrir={(c) => setAbierta({ fecha: c.fecha, tipo: c.tipo })} />
      </section>

      <VentanaEdicionMenu
        celda={celda}
        dia={dia ? `${dia.nombre} ${dia.corta}` : ""}
        hoy={hoy}
        esHoyOManana={Boolean(celda && (celda.fecha === hoy || celda.fecha === sumarDias(hoy, 1)))}
        alCerrar={() => setAbierta(null)}
      />
    </div>
  );
}
