"use client";

import { CheckCircle2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Incidencia } from "@/burra/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";

export type PuntoIncidenciasTipo = {
  tipo: Incidencia["tipo"];
  etiqueta: string;
  abiertas: number;
  resueltas: number;
};

type Props = {
  datos: PuntoIncidenciasTipo[];
  totalAbiertas: number;
  totalResueltas: number;
};

function plural(n: number, singular: string, pluralForma: string): string {
  return n === 1 ? singular : pluralForma;
}

/** Gráfico de incidencias de la sesión agrupadas por tipo (abiertas vs. resueltas). */
export function GraficoIncidenciasTipo({
  datos,
  totalAbiertas,
  totalResueltas,
}: Props) {
  const totalIncidencias = totalAbiertas + totalResueltas;

  return (
    <section
      aria-labelledby="titulo-grafico-incidencias-tipo"
      className="flex min-w-0 flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h2
            id="titulo-grafico-incidencias-tipo"
            className="titulo-seccion text-subtitulo text-acento"
          >
            Incidencias por tipo
          </h2>
          <p className="cifras text-nota text-texto-suave">
            {totalAbiertas} {plural(totalAbiertas, "abierta", "abiertas")} ·{" "}
            {totalResueltas} {plural(totalResueltas, "resuelta", "resueltas")}{" "}
            en la sesión
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-nota text-texto-suave">
            <span className="inline-flex items-center gap-1.5 font-semibold text-texto">
              <span aria-hidden className="size-2.5 rounded-sm bg-acento" />
              Abiertas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-sm bg-linea-fuerte"
              />
              Resueltas
            </span>
          </div>
          <span className="shrink-0 rounded-sm border border-dashed border-linea-fuerte px-1.5 py-0.5 text-nota leading-none text-texto-suave">
            Indicadores simulados
          </span>
        </div>
      </div>

      {totalIncidencias === 0 ? (
        <EstadoVacio
          icono={<CheckCircle2 aria-hidden strokeWidth={1.75} />}
          titulo="Sin incidencias registradas"
          descripcion="Las averías, retrasos, desvíos y cancelaciones de la sesión aparecerán aquí."
          className="min-h-[260px] justify-center"
        />
      ) : (
        <>
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer
              width="100%"
              height={260}
              minWidth={1}
              initialDimension={{ width: 520, height: 260 }}
            >
              <BarChart
                data={datos}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                barGap={4}
              >
                <CartesianGrid
                  stroke="var(--linea)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="etiqueta"
                  interval={0}
                  tick={{ fill: "var(--texto-suave)", fontSize: 13 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--linea)" }}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, (maximo: number) => Math.max(maximo, 1)]}
                  tick={{ fill: "var(--texto-suave)", fontSize: 13 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  isAnimationActive={false}
                  cursor={{ fill: "var(--superficie-hundida)" }}
                  formatter={(valor, nombre) => {
                    const cantidad = typeof valor === "number" ? valor : 0;
                    const serie =
                      typeof nombre === "string" ? nombre : "Incidencias";
                    return [
                      `${cantidad} ${plural(cantidad, "incidencia", "incidencias")}`,
                      serie,
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: "var(--superficie)",
                    border: "1px solid var(--linea)",
                    borderRadius: "var(--radio-control)",
                    color: "var(--texto)",
                    fontSize: "14px",
                  }}
                />
                <Bar
                  dataKey="abiertas"
                  name="Abiertas"
                  fill="var(--acento)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="resueltas"
                  name="Resueltas"
                  fill="var(--linea-fuerte)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul
            aria-label="Desglose de incidencias por tipo"
            className="grid grid-cols-2 gap-2 border-t border-linea pt-3 sm:grid-cols-4"
          >
            {datos.map((punto) => (
              <li
                key={punto.tipo}
                className="flex min-w-0 flex-col gap-0.5 rounded-sm bg-fondo px-2.5 py-2 text-nota"
              >
                <span className="font-semibold text-texto">
                  {punto.etiqueta}
                </span>
                <span className="cifras text-texto-suave">
                  {punto.abiertas} {plural(punto.abiertas, "abierta", "abiertas")}
                  {" · "}
                  {punto.resueltas}{" "}
                  {plural(punto.resueltas, "resuelta", "resueltas")}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
