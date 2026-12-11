"use client";

import { Bus } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import type { EstadoMostrado } from "@/burra/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";

export type PuntoEstadoFlota = {
  clave: EstadoMostrado;
  etiqueta: string;
  unidades: number;
  color: string;
};

type Props = {
  datos: PuntoEstadoFlota[];
  totalUnidades: number;
};

function plural(n: number, singular: string, pluralForma: string): string {
  return n === 1 ? singular : pluralForma;
}

function renderizarBarraEstado(props: BarShapeProps) {
  const carga = props.payload as Partial<PuntoEstadoFlota> | undefined;
  const color =
    typeof carga?.color === "string" ? carga.color : "var(--acento)";

  return (
    <Rectangle
      x={props.x}
      y={props.y}
      width={Math.max(0, props.width)}
      height={Math.max(0, props.height)}
      radius={props.radius}
      fill={color}
      isAnimationActive={false}
    />
  );
}

/** Gráfico principal: distribución de la flota según su estado mostrado en vivo. */
export function GraficoEstadoFlota({ datos, totalUnidades }: Props) {
  return (
    <section
      aria-labelledby="titulo-grafico-estado-flota"
      className="flex min-w-0 flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h2
            id="titulo-grafico-estado-flota"
            className="titulo-seccion text-subtitulo text-acento"
          >
            Flota por estado
          </h2>
          <p className="cifras text-nota text-texto-suave">
            Distribución en vivo de {totalUnidades}{" "}
            {plural(totalUnidades, "unidad", "unidades")} según estado mostrado
          </p>
        </div>
        <span className="shrink-0 rounded-sm border border-dashed border-linea-fuerte px-1.5 py-0.5 text-nota leading-none text-texto-suave">
          Indicadores simulados
        </span>
      </div>

      {totalUnidades === 0 ? (
        <EstadoVacio
          icono={<Bus aria-hidden strokeWidth={1.75} />}
          titulo="Sin unidades registradas"
          descripcion="Reinicia la demo para volver a cargar las unidades simuladas de la flota."
          className="min-h-[280px] justify-center"
        />
      ) : (
        <>
          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer
              width="100%"
              height={280}
              minWidth={1}
              initialDimension={{ width: 560, height: 280 }}
            >
              <BarChart
                layout="vertical"
                data={datos}
                margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--linea)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  domain={[0, (maximo: number) => Math.max(maximo, 1)]}
                  tick={{ fill: "var(--texto-suave)", fontSize: 13 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--linea)" }}
                />
                <YAxis
                  type="category"
                  dataKey="etiqueta"
                  width={126}
                  tick={{ fill: "var(--texto)", fontSize: 13 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  isAnimationActive={false}
                  cursor={{ fill: "var(--superficie-hundida)" }}
                  formatter={(valor) => {
                    const cantidad = typeof valor === "number" ? valor : 0;
                    return [
                      `${cantidad} ${plural(cantidad, "unidad", "unidades")}`,
                      "Cantidad",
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
                  dataKey="unidades"
                  name="Unidades"
                  barSize={22}
                  radius={[0, 4, 4, 0]}
                  shape={renderizarBarraEstado}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul
            aria-label="Desglose de unidades por estado"
            className="grid grid-cols-2 gap-2 border-t border-linea pt-3 sm:grid-cols-3"
          >
            {datos.map((punto) => (
              <li
                key={punto.clave}
                className="flex min-w-0 items-center justify-between gap-2 rounded-sm bg-fondo px-2.5 py-1.5 text-nota"
              >
                <span className="inline-flex min-w-0 items-center gap-2 text-texto-suave">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: punto.color }}
                  />
                  <span className="truncate">{punto.etiqueta}</span>
                </span>
                <span className="cifras shrink-0 font-semibold text-texto">
                  {punto.unidades}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
