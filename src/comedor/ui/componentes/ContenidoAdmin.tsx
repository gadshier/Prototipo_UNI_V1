"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { UMBRAL_POCAS, formatearHora, selectores, useComedor } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Indicador } from "@/compartido/componentes/Indicador";
import { Progress } from "@/compartido/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { BarraSimulaciones } from "./BarraSimulaciones";
import { BitacoraReciente } from "./BitacoraReciente";
import { ComparativaEntregas } from "./ComparativaEntregas";
import { GraficoMovimientos } from "./GraficoMovimientos";
import { plural } from "./plural";
import { detalleEntregas } from "./vistaCanales";
import {
  NOMBRES_FECHA,
  NOMBRES_TIPO,
  infoEstadoServicio,
  tituloServicio,
  type Fecha,
  type TipoServicio,
} from "./etiquetas";

const FECHAS: Fecha[] = ["HOY", "MANANA"];
const TIPOS: TipoServicio[] = ["DESAYUNO", "ALMUERZO", "CENA"];

/** Contenido del centro de control para administración (escritorio). */
export function ContenidoAdmin() {
  const servicios = useComedor((e) => e.servicios);
  const reloj = useComedor((e) => e.reloj);

  const [fecha, setFecha] = useState<Fecha>("HOY");
  const [tipo, setTipo] = useState<TipoServicio>("ALMUERZO");

  const servicio = servicios.find((s) => s.fecha === fecha && s.tipo === tipo) ?? servicios[0];
  const servicioId = servicio?.id ?? "";

  const contadores = useComedor((e) => selectores.contadores(e, servicioId));
  const estadoMostrado = useComedor((e) => selectores.estadoMostrado(e, servicioId));
  const ocupaciones = useComedor((e) => selectores.ocupacionTurnos(e, servicioId));
  const serieHoraria = useComedor((e) => selectores.serieHoraria(e, servicioId));
  const eventos = useComedor((e) => selectores.bitacora(e, 12));

  if (!servicio) {
    return (
      <EstadoVacio
        titulo="Sin servicios cargados"
        descripcion="Reinicia la demostración para restaurar los servicios del comedor."
      />
    );
  }

  const chip = infoEstadoServicio(estadoMostrado);
  const capacidadBase = Math.max(1, contadores.capacidad);
  const avanceEntregadas = Math.min(100, Math.round((contadores.entregadas / capacidadBase) * 100));
  const avanceComprometido = Math.min(
    100,
    Math.round(((contadores.entregadas + contadores.retenidas) / capacidadBase) * 100),
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-titulo-xl font-bold text-texto">Centro de control</h1>
            <ChipEstado tono={chip.tono} texto={chip.texto} />
          </div>
          <p className="cifras flex items-center gap-2 text-cuerpo-sm text-texto-suave">
            <Clock aria-hidden className="size-4" strokeWidth={1.75} />
            Hora demo: {formatearHora(reloj)} · {tituloServicio(servicio)} · Atención desde{" "}
            {formatearHora(servicio.horaServicio)}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-nota font-semibold text-texto-suave">Fecha</span>
            <Select value={fecha} onValueChange={(v) => setFecha(v as Fecha)}>
              <SelectTrigger aria-label="Fecha del servicio" className="min-w-32 bg-superficie font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FECHAS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {NOMBRES_FECHA[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-nota font-semibold text-texto-suave">Servicio</span>
            <Select value={tipo} onValueChange={(v) => setTipo(v as TipoServicio)}>
              <SelectTrigger aria-label="Tipo de servicio" className="min-w-36 bg-superficie font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {NOMBRES_TIPO[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <BarraSimulaciones key={servicio.id} servicioId={servicio.id} estadoServicio={estadoMostrado} />

      <section aria-label="Indicadores del servicio" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Indicador
          etiqueta="Planificadas"
          valor={contadores.planificadas}
          detalle={`Capacidad: ${contadores.capacidad}`}
        />
        <Indicador etiqueta="Retenidas" valor={contadores.retenidas} detalle="Reservas por recoger" tono="ambar" />
        <Indicador
          etiqueta="Entregadas"
          valor={contadores.entregadas}
          detalle={detalleEntregas(contadores)}
          tono="verde"
        />
        <Indicador
          etiqueta="Disponibles"
          valor={contadores.disponibles}
          detalle={
            contadores.disponibles === 0
              ? "Sin cupos"
              : contadores.disponibles <= UMBRAL_POCAS
                ? "Quedan pocas"
                : "Con cupos"
          }
          tono={contadores.disponibles === 0 ? "rojo" : "acento"}
        />
        <Indicador etiqueta="Canceladas" valor={contadores.canceladas} detalle="Liberadas a tiempo" tono="gris" />
        <Indicador
          etiqueta="No recogidas"
          valor={contadores.noShow}
          detalle="Liberadas al vencer"
          tono={contadores.noShow > 0 ? "rojo" : "gris"}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="titulo-seccion text-subtitulo text-texto">Avance de consumo</h2>
            <p className="cifras text-cuerpo-sm text-texto-suave">
              {plural(contadores.entregadas, "entregada", "entregadas")} y {plural(contadores.retenidas, "retenida", "retenidas")} de {plural(contadores.capacidad, "ración", "raciones")}
            </p>
          </div>
          <p className="cifras font-display text-titulo font-semibold text-acento">
            {avanceEntregadas}% servido · {avanceComprometido}% comprometido
          </p>
        </div>
        <Progress value={avanceEntregadas} aria-label="Porcentaje de raciones entregadas" className="h-3" />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <GraficoMovimientos datos={serieHoraria} />
        </div>
        <div className="min-w-0 lg:col-span-1">
          <ComparativaEntregas contadores={contadores} ocupaciones={ocupaciones} />
        </div>
      </div>

      <BitacoraReciente eventos={eventos} />
    </div>
  );
}
