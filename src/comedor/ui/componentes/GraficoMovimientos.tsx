"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";

export type PuntoSerie = {
  intervalo: string;
  reservas: number;
  entregas: number;
};

type Props = {
  datos: PuntoSerie[];
};

/** Gráfico principal de reservas y entregas por tramos de 30 minutos (un solo color de acento). */
export function GraficoMovimientos({ datos }: Props) {
  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="titulo-seccion text-subtitulo text-texto">Reservas y entregas por tramo</h2>
          <p className="text-nota text-texto-suave">Tramos de 30 minutos · datos simulados</p>
        </div>
        <div className="flex items-center gap-4 text-nota text-texto-suave">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm bg-linea-fuerte" />
            Reservas creadas
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-texto">
            <span aria-hidden className="size-2.5 rounded-sm bg-acento" />
            Entregas realizadas
          </span>
        </div>
      </div>

      {datos.length === 0 ? (
        <EstadoVacio
          titulo="Sin movimientos todavía"
          descripcion="Aún no hay reservas ni entregas registradas para este servicio."
          className="min-h-70 justify-center"
        />
      ) : (
        <div className="h-[300px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 300 }}>
            <BarChart data={datos} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
              <CartesianGrid stroke="var(--linea)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="intervalo"
                tick={{ fill: "var(--texto-suave)", fontSize: 13 }}
                tickLine={false}
                axisLine={{ stroke: "var(--linea)" }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--texto-suave)", fontSize: 13 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--superficie-hundida)" }}
                contentStyle={{
                  backgroundColor: "var(--superficie)",
                  border: "1px solid var(--linea)",
                  borderRadius: "var(--radio-control)",
                  color: "var(--texto)",
                  fontSize: "14px",
                }}
              />
              <Bar
                dataKey="reservas"
                name="Reservas creadas"
                fill="var(--linea-fuerte)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="entregas"
                name="Entregas realizadas"
                fill="var(--acento)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
