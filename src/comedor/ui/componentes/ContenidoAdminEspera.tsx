"use client";

import { useState } from "react";
import { Bell, Clock, ListOrdered } from "lucide-react";
import { toast } from "sonner";
import { MENSAJES, acciones, formatearHora, selectores, useComedor } from "@/comedor/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { Indicador } from "@/compartido/componentes/Indicador";
import { useAccionUnica } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/compartido/ui/select";
import { PanelLineaTiempoRacion } from "./PanelLineaTiempoRacion";
import { PanelListaEspera } from "./PanelListaEspera";
import { TablaReservasConfirmadas } from "./TablaReservasConfirmadas";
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

/** Contenido de espera, vencimientos y raciones liberadas (P1). */
export function ContenidoAdminEspera() {
  const servicios = useComedor((e) => e.servicios);
  const reloj = useComedor((e) => e.reloj);
  // Criterio único de vigencia (el mismo de la pantalla del estudiante).
  const avisoLiberadas = useComedor((e) => selectores.avisoLiberadasVigente(e));

  const [fecha, setFecha] = useState<Fecha>("HOY");
  const [tipo, setTipo] = useState<TipoServicio>("ALMUERZO");
  const [codigoTrazabilidad, setCodigoTrazabilidad] = useState("");

  const servicio = servicios.find((s) => s.fecha === fecha && s.tipo === tipo) ?? servicios[0];
  const servicioId = servicio?.id ?? "";

  const contadores = useComedor((e) => selectores.contadores(e, servicioId));
  const estadoMostrado = useComedor((e) => selectores.estadoMostrado(e, servicioId));
  const espera = useComedor((e) => selectores.listaEspera(e, servicioId));
  const confirmadas = useComedor((e) => selectores.reservasConfirmadas(e, servicioId));

  const avisarUnaVez = useAccionUnica(publicarAviso);

  if (!servicio) {
    return (
      <EstadoVacio
        icono={<ListOrdered />}
        titulo="Sin servicios cargados"
        descripcion="Reinicia la demostración para restaurar los servicios del comedor."
      />
    );
  }

  const chip = infoEstadoServicio(estadoMostrado);
  const servicioAviso = avisoLiberadas ? servicios.find((s) => s.id === avisoLiberadas.servicioId) : undefined;
  // Solo se avisa de cupos que de verdad se pueden reservar (misma regla que la lógica).
  const razonSinAviso =
    servicio.estado !== "ABIERTO"
      ? `${MENSAJES.SERVICIO_NO_ABIERTO}: no se puede reservar, así que no hay nada que avisar.`
      : contadores.disponibles <= 0
        ? MENSAJES.SIN_CUPO
        : null;
  const sinCuposParaAviso = razonSinAviso !== null;

  function publicarAviso() {
    if (!servicio) return;
    const res = acciones.avisarRacionesLiberadas(servicio.id);
    if (!res.ok) {
      toast.error(res.mensaje);
      return;
    }
    toast.success(`Aviso publicado para ${tituloServicio(servicio).toLowerCase()} (simulado)`);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-titulo-xl font-bold text-texto">Espera y raciones liberadas</h1>
            <ChipEstado tono={chip.tono} texto={chip.texto} />
          </div>
          <p className="cifras flex items-center gap-2 text-cuerpo-sm text-texto-suave">
            <Clock aria-hidden className="size-4" strokeWidth={1.75} />
            Hora demo: {formatearHora(reloj)} · {tituloServicio(servicio)}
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

      <section aria-label="Estado de raciones del servicio" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Indicador
          etiqueta="Retenidas"
          valor={contadores.retenidas}
          detalle="Con reserva confirmada; ocupan cupo"
          tono="ambar"
        />
        <Indicador
          etiqueta="Disponibles"
          valor={contadores.disponibles}
          detalle="Libres para reservar, reasignar o puerta"
          tono={contadores.disponibles === 0 ? "rojo" : "acento"}
        />
        <Indicador
          etiqueta="Entregadas"
          valor={contadores.entregadas}
          detalle="Ración ya servida (digital o convencional)"
          tono="verde"
        />
        <Indicador
          etiqueta="No recogidas"
          valor={contadores.noShow}
          detalle="Reservas vencidas que liberaron su cupo"
          tono={contadores.noShow > 0 ? "rojo" : "gris"}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="titulo-seccion text-subtitulo text-texto">Aviso a estudiantes</h2>
          <p className="text-cuerpo-sm text-texto-suave">
            {servicioAviso && avisoLiberadas
              ? `Aviso simulado activo desde las ${formatearHora(avisoLiberadas.hora)} para ${tituloServicio(servicioAviso).toLowerCase()}.`
              : "Publica un aviso simulado visible en la pantalla del estudiante cuando haya raciones liberadas."}
          </p>
          {sinCuposParaAviso && (
            <p id="explicacion-aviso-sin-cupo" className="text-nota font-medium text-rojo-texto">
              Deshabilitado: {razonSinAviso}
            </p>
          )}
        </div>

        <Button
          type="button"
          disabled={avisarUnaVez.ocupado || sinCuposParaAviso}
          aria-describedby={sinCuposParaAviso ? "explicacion-aviso-sin-cupo" : undefined}
          onClick={() => avisarUnaVez.ejecutar()}
        >
          <Bell aria-hidden />
          Avisar raciones liberadas
        </Button>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <PanelListaEspera
            servicioId={servicio.id}
            estadoMostrado={estadoMostrado}
            espera={espera}
            alReasignar={(codigo) => setCodigoTrazabilidad(codigo)}
          />
        </div>
        <div className="min-w-0 lg:col-span-7">
          <PanelLineaTiempoRacion
            codigo={codigoTrazabilidad}
            alCambiarCodigo={setCodigoTrazabilidad}
          />
        </div>
      </div>

      <TablaReservasConfirmadas
        key={servicio.id}
        servicio={servicio}
        estadoMostrado={estadoMostrado}
        confirmadas={confirmadas}
        alVencer={(codigo) => setCodigoTrazabilidad(codigo)}
      />
    </div>
  );
}
