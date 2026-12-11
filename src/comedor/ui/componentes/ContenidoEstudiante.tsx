"use client";

import { useState } from "react";
import { Bell, Calendar, Ticket, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { acciones, selectores, useComedor } from "@/comedor/aplicacion";
import { EstadoVacio } from "@/compartido/componentes/EstadoVacio";
import { useAccionUnica } from "@/compartido/estado";
import { Alert, AlertDescription, AlertTitle } from "@/compartido/ui/alert";
import { Button } from "@/compartido/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/compartido/ui/tabs";
import { cn } from "@/compartido/utilidades/cn";
import { FlujoReserva } from "./FlujoReserva";
import { PanelDisponibilidadMenu } from "./PanelDisponibilidadMenu";
import { TarjetaMenu } from "./TarjetaMenu";
import { VistaMiReserva } from "./VistaMiReserva";
import { NOMBRES_FECHA, NOMBRES_TIPO, tituloServicio, type Fecha, type TipoServicio } from "./etiquetas";

type Vista = "MENU" | "RESERVAR" | "MI_RESERVA";

const TIPOS_SERVICIO: TipoServicio[] = ["DESAYUNO", "ALMUERZO", "CENA"];
const FECHAS: Fecha[] = ["HOY", "MANANA"];

/** Contenido principal del estudiante (celular): menú, reserva en pasos cortos y carnet/QR. */
export function ContenidoEstudiante() {
  const sesion = useComedor((e) => e.sesion);
  const estudiante = useComedor((e) => e.beneficiarios.find((b) => b.codigo === e.sesion));
  const servicios = useComedor((e) => e.servicios);
  // Criterio único de vigencia (el mismo de Admin Espera): nunca junto a «Agotado» ni con el servicio cerrado.
  const avisoLiberadas = useComedor((e) => selectores.avisoLiberadasVigente(e));

  const [fecha, setFecha] = useState<Fecha>("HOY");
  const [tipo, setTipo] = useState<TipoServicio>("ALMUERZO");
  const [vista, setVista] = useState<Vista>("MENU");
  const [mensajeAccion, setMensajeAccion] = useState<string | null>(null);

  const servicio = servicios.find((s) => s.fecha === fecha && s.tipo === tipo) ?? servicios[0];
  const servicioId = servicio?.id ?? "";

  const contadores = useComedor((e) => selectores.contadores(e, servicioId));
  const estadoMostrado = useComedor((e) => selectores.estadoMostrado(e, servicioId));
  const nivel = useComedor((e) => selectores.nivelDisponibilidad(e, servicioId));
  const reserva = useComedor((e) => selectores.reservaDe(e, servicioId, sesion));
  const tieneRacion = useComedor((e) => selectores.tieneRacion(e, servicioId, sesion));
  const posicionEspera = useComedor((e) => selectores.posicionEnEspera(e, servicioId, sesion));
  // Un doble toque no debe repetir la lista de espera.
  // La intención de asistir (`acciones.registrarIntencion`) queda en el dominio, sin botón en la vista (O1-C, letra D).
  const esperaUnaVez = useAccionUnica(entrarAListaEspera);

  if (!servicio) {
    return (
      <div className="p-4">
        <EstadoVacio
          icono={<UtensilsCrossed />}
          titulo="No hay servicios disponibles"
          descripcion="Reinicia la demostración para cargar la programación del comedor."
        />
      </div>
    );
  }

  const nombreEstudiante = estudiante?.nombre ?? "Estudiante UNI";
  const servicioAviso =
    avisoLiberadas ? servicios.find((s) => s.id === avisoLiberadas.servicioId) : undefined;

  function cambiarServicio(nuevaFecha: Fecha, nuevoTipo: TipoServicio) {
    setFecha(nuevaFecha);
    setTipo(nuevoTipo);
    setMensajeAccion(null);
    if (vista === "RESERVAR") setVista("MENU");
  }

  function entrarAListaEspera() {
    if (!servicio) return;
    setMensajeAccion(null);
    const res = acciones.unirseAEspera(servicio.id, sesion);
    if (!res.ok) {
      setMensajeAccion(res.mensaje);
      return;
    }
    toast.success("Te anotaste en la lista de espera", {
      description: `Puesto ${res.posicion}. No promete ración.`,
    });
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6">
        <header className="flex flex-col gap-3">
          <div>
            <h1 className="font-display text-titulo font-bold text-texto">{tituloServicio(servicio)}</h1>
            <p className="cifras text-cuerpo-sm text-texto-suave">
              {nombreEstudiante} · {sesion}
            </p>
          </div>

          {servicioAviso && (
            <Alert className="border-ambar-borde bg-ambar-suave text-ambar-texto">
              <Bell aria-hidden className="size-4" />
              <AlertTitle>Raciones liberadas (simulado)</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-ambar-texto">
                <span>Hay cupos liberados en {tituloServicio(servicioAviso).toLowerCase()}.</span>
                <Button type="button" variant="outline" onClick={() => acciones.cerrarAvisoLiberadas()}>
                  Cerrar aviso
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div
            className="grid grid-cols-2 gap-1 rounded-control bg-hundida p-1"
            role="group"
            aria-label="Fecha del servicio"
          >
            {FECHAS.map((f) => {
              const activo = fecha === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => cambiarServicio(f, tipo)}
                  className={cn(
                    "flex h-11 items-center justify-center gap-1.5 rounded-[calc(var(--radio-control)-4px)] text-cuerpo-sm font-semibold transition-colors duration-150",
                    activo ? "bg-superficie text-acento shadow-1" : "text-texto-suave hover:text-texto",
                  )}
                >
                  <Calendar aria-hidden className="size-4" strokeWidth={1.75} />
                  {NOMBRES_FECHA[f]}
                </button>
              );
            })}
          </div>

          <Tabs value={tipo} onValueChange={(v) => cambiarServicio(fecha, v as TipoServicio)}>
            <TabsList className="w-full">
              {TIPOS_SERVICIO.map((t) => (
                <TabsTrigger key={t} value={t} className="min-h-11">
                  {NOMBRES_TIPO[t]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </header>

        {vista === "MENU" && (
          <div className="flex flex-col gap-4">
            <PanelDisponibilidadMenu
              servicio={servicio}
              contadores={contadores}
              estadoMostrado={estadoMostrado}
              nivel={nivel}
              reserva={reserva}
              tieneRacion={tieneRacion}
              posicionEspera={posicionEspera}
              mensajeAccion={mensajeAccion}
              alReservar={() => setVista("RESERVAR")}
              alVerReserva={() => setVista("MI_RESERVA")}
              alUnirseAEspera={() => esperaUnaVez.ejecutar()}
              menu={<TarjetaMenu menu={servicio.menu} />}
            />
          </div>
        )}

        {vista === "RESERVAR" && (
          <FlujoReserva
            servicio={servicio}
            sesion={sesion}
            nombreEstudiante={nombreEstudiante}
            alVolver={() => setVista("MENU")}
            alConfirmar={() => setVista("MI_RESERVA")}
            alIrAEspera={() => setVista("MENU")}
          />
        )}

        {vista === "MI_RESERVA" && (
          <VistaMiReserva
            servicio={servicio}
            sesion={sesion}
            nombreEstudiante={nombreEstudiante}
            alIrAMenu={() => setVista("MENU")}
            alReservarDeNuevo={() => setVista("RESERVAR")}
          />
        )}
      </div>

      <nav
        aria-label="Vistas del estudiante"
        className="sticky bottom-0 z-10 grid grid-cols-2 gap-2 border-t border-linea bg-superficie px-4 py-2"
      >
        <button
          type="button"
          onClick={() => setVista("MENU")}
          aria-current={vista === "MENU" || vista === "RESERVAR" ? "page" : undefined}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-control text-cuerpo-sm font-semibold transition-colors duration-150",
            vista === "MENU" || vista === "RESERVAR"
              ? "bg-acento-suave text-acento-fuerte"
              : "text-texto-suave hover:bg-hundida hover:text-texto",
          )}
        >
          <UtensilsCrossed aria-hidden className="size-4" strokeWidth={1.75} />
          Menú y cupos
        </button>
        <button
          type="button"
          onClick={() => setVista("MI_RESERVA")}
          aria-current={vista === "MI_RESERVA" ? "page" : undefined}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-control text-cuerpo-sm font-semibold transition-colors duration-150",
            vista === "MI_RESERVA"
              ? "bg-acento-suave text-acento-fuerte"
              : "text-texto-suave hover:bg-hundida hover:text-texto",
          )}
        >
          <Ticket aria-hidden className="size-4" strokeWidth={1.75} />
          <span>Mi reserva{reserva?.estado === "CONFIRMADA" ? " (activa)" : ""}</span>
        </button>
      </nav>
    </div>
  );
}
