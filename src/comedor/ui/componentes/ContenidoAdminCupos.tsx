"use client";

import { useState } from "react";
import { CalendarClock, Clock } from "lucide-react";
import { formatearHora, selectores, useComedor } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Indicador } from "@/compartido/componentes/Indicador";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { TablaRegistroCambios } from "./TablaRegistroCambios";
import { TablaServiciosCupos } from "./TablaServiciosCupos";
import { VentanaEdicionServicio } from "./VentanaEdicionServicio";
import { NOMBRES_FECHA, tituloServicio, type Fecha } from "./etiquetas";

const FECHAS: Fecha[] = ["HOY", "MANANA"];

/**
 * Contenido de administración de servicios, turnos y capacidad (P1).
 * Turnos y ajuste de capacidad se editan en una ventana emergente (O1-C, letras I y J).
 */
export function ContenidoAdminCupos() {
  const servicios = useComedor((e) => e.servicios);
  const reloj = useComedor((e) => e.reloj);

  const [fecha, setFecha] = useState<Fecha>("HOY");
  const [servicioElegidoId, setServicioElegidoId] = useState<string>("hoy-almuerzo");
  const [edicionAbierta, setEdicionAbierta] = useState(false);

  const serviciosDelDia = servicios.filter((s) => s.fecha === fecha);
  const servicio =
    serviciosDelDia.find((s) => s.id === servicioElegidoId) ?? serviciosDelDia[0] ?? servicios[0];
  const servicioId = servicio?.id ?? "";

  const contadores = useComedor((e) => selectores.contadores(e, servicioId));

  if (!servicio) {
    return (
      <EstadoVacio
        icono={<CalendarClock />}
        titulo="Sin servicios cargados"
        descripcion="Reinicia la demostración para restaurar los servicios del comedor."
      />
    );
  }

  const entregadasEnComedor = Math.max(0, contadores.entregadas - contadores.paraLlevar);

  function cambiarFecha(nuevaFecha: Fecha) {
    setFecha(nuevaFecha);
    const candidatos = servicios.filter((s) => s.fecha === nuevaFecha);
    const almuerzo = candidatos.find((s) => s.tipo === "ALMUERZO") ?? candidatos[0];
    if (almuerzo) setServicioElegidoId(almuerzo.id);
  }

  function abrirEdicion(id: string) {
    setServicioElegidoId(id);
    setEdicionAbierta(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-titulo-xl font-bold text-texto">Servicios, turnos y cupos</h1>
          <p className="cifras flex items-center gap-2 text-cuerpo-sm text-texto-suave">
            <Clock aria-hidden className="size-4" strokeWidth={1.75} />
            Hora demo: {formatearHora(reloj)} · Servicios de {NOMBRES_FECHA[fecha].toLowerCase()}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-nota font-semibold text-texto-suave">Fecha</span>
          <Select value={fecha} onValueChange={(v) => cambiarFecha(v as Fecha)}>
            <SelectTrigger aria-label="Fecha de los servicios" className="min-w-36 bg-superficie font-semibold">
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
      </header>

      <TablaServiciosCupos servicios={serviciosDelDia} alEditar={abrirEdicion} />

      <section aria-label="Total compartido entre comedor y para llevar" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="titulo-seccion text-subtitulo text-texto">Modalidad y total</h2>
          <p className="text-nota text-texto-suave">
            Comer en el comedor y para llevar descuentan del mismo total de {tituloServicio(servicio).toLowerCase()}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Indicador
            etiqueta="Capacidad total"
            valor={contadores.capacidad}
            detalle={`Planificadas: ${contadores.planificadas}`}
          />
          <Indicador
            etiqueta="Disponibles"
            valor={contadores.disponibles}
            detalle="Compartidas (comedor y llevar)"
            tono={contadores.disponibles === 0 ? "rojo" : "acento"}
          />
          <Indicador
            etiqueta="Entregadas en comedor"
            valor={entregadasEnComedor}
            detalle="Consumo en salón"
            tono="verde"
          />
          <Indicador
            etiqueta="Entregadas para llevar"
            valor={contadores.paraLlevar}
            detalle="Mismo inventario del servicio"
            tono="gris"
          />
        </div>
      </section>

      <TablaRegistroCambios />

      <VentanaEdicionServicio
        abierta={edicionAbierta}
        servicios={serviciosDelDia}
        servicio={servicio}
        alCambiarServicio={setServicioElegidoId}
        alCambiarAbierta={setEdicionAbierta}
      />
    </div>
  );
}
