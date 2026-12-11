"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";

export type PuntoConsumoServicio = {
  nombre: string;
  entregadas: number;
  retenidas: number;
  sobrantes: number;
};

type Props = {
  datos: PuntoConsumoServicio[];
};

/** Gráfico principal de consumo por día y servicio (un solo color de acento granate). */
export function GraficoConsumoServicios({ datos }: Props) {
  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="titulo-seccion text-subtitulo text-texto">Consumo por servicio</h2>
          <p className="text-nota text-texto-suave">
            Entregadas, retenidas y disponibles (sobrantes) · datos simulados
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-nota text-texto-suave">
          <span className="inline-flex items-center gap-1.5 font-semibold text-texto">
            <span aria-hidden className="size-2.5 rounded-sm bg-acento" />
            Entregadas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm bg-linea-fuerte" />
            Retenidas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm bg-gris" />
            Disponibles
          </span>
        </div>
      </div>

      {datos.length === 0 ? (
        <EstadoVacio
          titulo="Sin servicios en este periodo"
          descripcion="Cambia el filtro de fecha para visualizar los servicios."
          className="min-h-70 justify-center"
        />
      ) : (
        <div className="h-[300px] w-full min-w-0">
          <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
            <BarChart data={datos} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
              <CartesianGrid stroke="var(--linea)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="nombre"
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
                dataKey="entregadas"
                name="Entregadas"
                fill="var(--acento)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="retenidas"
                name="Retenidas"
                fill="var(--linea-fuerte)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="sobrantes"
                name="Disponibles"
                fill="var(--estado-gris)"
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
