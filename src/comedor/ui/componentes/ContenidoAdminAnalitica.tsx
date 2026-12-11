"use client";

import { useMemo, useState } from "react";
import { ChartColumn, Clock, Sparkles } from "lucide-react";
import { formatearHora, selectores, useComedor } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Indicador } from "@/compartido/componentes/Indicador";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { GraficoConsumoServicios, type PuntoConsumoServicio } from "./GraficoConsumoServicios";
import { plural } from "./plural";
import { TablaAnaliticaServicios, type FilaAnaliticaServicio } from "./TablaAnaliticaServicios";
import { NOMBRES_TIPO, infoEstadoServicio, tituloServicio } from "./etiquetas";

type FiltroFecha = "TODOS" | "HOY" | "MANANA";


/** Contenido de analítica ilustrativa para administración (P2). */
export function ContenidoAdminAnalitica() {
  const estado = useComedor((e) => e);
  const [filtroFecha, setFiltroFecha] = useState<FiltroFecha>("TODOS");

  const filas = useMemo<FilaAnaliticaServicio[]>(() => {
    return estado.servicios
      .filter((s) => filtroFecha === "TODOS" || s.fecha === filtroFecha)
      .map((servicio) => {
        const contadores = selectores.contadores(estado, servicio.id);
        const estadoMostrado = selectores.estadoMostrado(estado, servicio.id);
        return {
          servicio,
          contadores,
          estadoMostrado,
          porcentajeUso:
            contadores.capacidad > 0 ? Math.round((contadores.entregadas / contadores.capacidad) * 100) : 0,
        };
      });
  }, [estado, filtroFecha]);

  const datosGrafico = useMemo<PuntoConsumoServicio[]>(() => {
    return filas.map(({ servicio, contadores }) => ({
      nombre: `${NOMBRES_TIPO[servicio.tipo]} ${servicio.fecha === "HOY" ? "hoy" : "mañana"}`,
      entregadas: contadores.entregadas,
      retenidas: contadores.retenidas,
      sobrantes: Math.max(0, contadores.disponibles),
    }));
  }, [filas]);

  const resumenHoyManana = useMemo(() => {
    let capacidadHoy = 0;
    let entregadasHoy = 0;
    let disponiblesHoy = 0;
    let noShowHoy = 0;
    let planificadasManana = 0;
    const serviciosManana: { id: string; titulo: string; capacidad: number; estado: ReturnType<typeof infoEstadoServicio> }[] = [];

    for (const s of estado.servicios) {
      const c = selectores.contadores(estado, s.id);
      if (s.fecha === "HOY") {
        capacidadHoy += c.capacidad;
        entregadasHoy += c.entregadas;
        disponiblesHoy += c.disponibles;
        noShowHoy += c.noShow;
      } else {
        planificadasManana += c.capacidad;
        serviciosManana.push({
          id: s.id,
          titulo: tituloServicio(s),
          capacidad: c.capacidad,
          estado: infoEstadoServicio(selectores.estadoMostrado(estado, s.id)),
        });
      }
    }

    const aprovechamientoHoy = capacidadHoy > 0 ? Math.round((entregadasHoy / capacidadHoy) * 100) : 0;

    return {
      capacidadHoy,
      entregadasHoy,
      disponiblesHoy,
      noShowHoy,
      aprovechamientoHoy,
      planificadasManana,
      serviciosManana,
    };
  }, [estado]);

  if (estado.servicios.length === 0) {
    return (
      <EstadoVacio
        icono={<ChartColumn />}
        titulo="Sin datos para analizar"
        descripcion="Reinicia la demostración para cargar los servicios y movimientos del comedor."
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-titulo-xl font-bold text-texto">Analítica ilustrativa</h1>
            <ChipEstado tono="ambar" texto="Datos simulados" />
          </div>
          <p className="cifras flex items-center gap-2 text-cuerpo-sm text-texto-suave">
            <Clock aria-hidden className="size-4" strokeWidth={1.75} />
            Hora demo: {formatearHora(estado.reloj)} · Resumen por día y servicio
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-nota font-semibold text-texto-suave">Periodo</span>
          <Select value={filtroFecha} onValueChange={(v) => setFiltroFecha(v as FiltroFecha)}>
            <SelectTrigger aria-label="Filtrar periodo" className="min-w-40 bg-superficie font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Hoy y mañana</SelectItem>
              <SelectItem value="HOY">Solo hoy</SelectItem>
              <SelectItem value="MANANA">Solo mañana</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      <section aria-label="Indicadores de consumo" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Indicador
          etiqueta="Preparadas hoy"
          valor={resumenHoyManana.capacidadHoy}
          detalle="Capacidad total del día"
        />
        <Indicador
          etiqueta="Entregadas hoy"
          valor={resumenHoyManana.entregadasHoy}
          detalle={`${resumenHoyManana.aprovechamientoHoy}% de aprovechamiento`}
          tono="verde"
        />
        <Indicador
          etiqueta="Sobrantes / disponibles"
          valor={resumenHoyManana.disponiblesHoy}
          detalle={`${plural(resumenHoyManana.noShowHoy, "reserva vencida", "reservas vencidas")} hoy`}
          tono={resumenHoyManana.disponiblesHoy === 0 ? "rojo" : "acento"}
        />
        <Indicador
          etiqueta="Planificadas mañana"
          valor={resumenHoyManana.planificadasManana}
          detalle={plural(resumenHoyManana.serviciosManana.length, "servicio programado", "servicios programados")}
          tono="gris"
        />
      </section>

      <GraficoConsumoServicios datos={datosGrafico} />

      <TablaAnaliticaServicios filas={filas} />

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles aria-hidden className="size-5 text-acento" strokeWidth={1.75} />
              <h2 className="font-display text-subtitulo font-bold text-texto">Pronóstico del próximo día</h2>
            </div>
            <ChipEstado tono="ambar" texto="Simulación; no es un modelo de IA entrenado" />
          </div>

          <p className="text-cuerpo-sm text-texto-suave">
            Referencia basada únicamente en la capacidad planificada para mañana en el prototipo. No calcula
            demanda con modelos predictivos ni histórico de varios días.
          </p>

          {resumenHoyManana.serviciosManana.length === 0 ? (
            <EstadoVacio
              titulo="Sin programación para mañana"
              descripcion="No hay servicios cargados para el día siguiente."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {resumenHoyManana.serviciosManana.map((item) => {
                return (
                  <div key={item.id} className="flex flex-col gap-1.5 rounded-control border border-linea bg-fondo p-4">
                    <span className="text-nota font-semibold text-texto-suave">{item.titulo}</span>
                    <span className="cifras font-display text-titulo font-semibold text-acento">
                      {plural(item.capacidad, "ración", "raciones")}
                    </span>
                    <span className="text-nota text-texto-suave">Capacidad planificada · {item.estado.texto}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 lg:col-span-5">
          <h2 className="titulo-seccion text-subtitulo text-texto">Fases futuras</h2>
          <p className="text-cuerpo-sm text-texto-suave">
            Esta demostración muestra solo el día de hoy y la programación de mañana. Cuando el sistema guarde el
            histórico real del comedor, se podrá añadir:
          </p>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-cuerpo-sm text-texto">
            <li>Segmentación de asistentes habituales frente a ocasionales.</li>
            <li>Series históricas de varias semanas por turno, facultad y clima.</li>
            <li>Pronóstico estadístico entrenado para ajustar compras e insumos.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
