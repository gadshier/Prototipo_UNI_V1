"use client";

import { useState } from "react";
import { UserCheck } from "lucide-react";
import { plural, selectoresGestion, useComedor, type Servicio } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { NOMBRES_TIPO } from "./etiquetas";
import { TablaNoRecogidos } from "./TablaNoRecogidos";

type Filtro = "TODOS" | Servicio["tipo"];
const FILTROS: Filtro[] = ["TODOS", "DESAYUNO", "ALMUERZO", "CENA"];

/** Añadido A2. No recogidos: quien reservó, no recogió y no canceló, con justificación y reincidencia. */
export function ContenidoAdminNoRecogidos() {
  const todas = useComedor((e) => selectoresGestion.noRecogidos(e));
  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const filas = filtro === "TODOS" ? todas : todas.filter((f) => f.tipo === filtro);
  const porRevisar = filas.filter((f) => f.estado === "POR_REVISAR").length;
  const aceptadas = filas.filter((f) => f.estado === "JUSTIFICACION_ACEPTADA").length;
  const faltas = filas.filter((f) => f.estado === "FALTA_REGISTRADA").length;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-titulo-xl font-bold text-texto">No recogidos</h1>
          <p className="text-cuerpo-sm text-texto-suave">
            Reservas que no se recogieron ni se cancelaron. Revisa la justificación y decide. Datos de ejemplo.
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-nota font-semibold text-texto-suave">Servicio</span>
          <Select value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
            <SelectTrigger aria-label="Filtrar por servicio" className="min-w-40 bg-superficie font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTROS.map((f) => (
                <SelectItem key={f} value={f}>
                  {f === "TODOS" ? "Todos los servicios" : NOMBRES_TIPO[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="titulo-seccion text-subtitulo text-texto">Sin recoger</h2>
          <p className="cifras text-nota text-texto-suave">
            {plural(porRevisar, "por revisar", "por revisar")} · {plural(aceptadas, "justificación aceptada", "justificaciones aceptadas")} ·{" "}
            {plural(faltas, "falta registrada", "faltas registradas")}
          </p>
        </div>
        {filas.length === 0 ? (
          <EstadoVacio
            icono={<UserCheck />}
            titulo="Sin no recogidos en este servicio"
            descripcion="Cuando una reserva venza sin recogerse ni cancelarse, aparecerá aquí."
          />
        ) : (
          <TablaNoRecogidos filas={filas} />
        )}
      </section>
    </div>
  );
}
