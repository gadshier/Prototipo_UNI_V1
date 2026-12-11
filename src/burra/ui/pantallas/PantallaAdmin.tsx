"use client";

import { Compass } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import {
  RUTAS,
  almacen,
  selectores,
  useBurra,
  type EstadoMostrado,
} from "@/burra/aplicacion";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { Indicador } from "@/compartido/componentes/Indicador";
import { useAlmacenSincronizado } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import { BandejaIncidenciasAdmin } from "../componentes/BandejaIncidenciasAdmin";
import { leerEpocaReinicio, suscribirReinicios } from "../componentes/presentacion";
import { ControlesSimulacion } from "../componentes/ControlesSimulacion";
import { FormularioAvisoAdmin } from "../componentes/FormularioAvisoAdmin";
import { HistorialSesionAdmin } from "../componentes/HistorialSesionAdmin";
import { MapaBurra } from "../componentes/MapaBurra";
import { PanelSimulacionAdmin } from "../componentes/PanelSimulacionAdmin";
import { TablaFlotaAdmin } from "../componentes/TablaFlotaAdmin";

// Referencia estable para el selector cuando no hay unidad elegida.
const SIN_ETAS: ReturnType<typeof selectores.etaPorParadero> = [];

/** Centro de control de Transporte (escritorio, P0 — ESPEC §7.5). */
export function PantallaAdmin() {
  const listo = useAlmacenSincronizado(almacen, { sincronizarVentanas: false });

  const flota = useBurra((e) => selectores.flota(e));
  const ind = useBurra((e) => selectores.indicadores(e));
  const horaReloj = useBurra((e) => selectores.horaReloj(e));

  const [filtroRuta, setFiltroRuta] = useState<string>("TODAS");
  const [filtroEstado, setFiltroEstado] = useState<EstadoMostrado | "TODOS">(
    "TODOS",
  );
  const [busSeleccionadoId, setBusSeleccionadoId] = useState<string | null>(
    null,
  );
  const [claveEncuadreCompleto, setClaveEncuadreCompleto] = useState(0);
  const etasBusSeleccionado = useBurra((e) =>
    busSeleccionadoId ? selectores.etaPorParadero(e, busSeleccionadoId) : SIN_ETAS,
  );
  // Texto estable (no un arreglo nuevo en cada tic) con las rutas canceladas.
  const firmaCanceladas = useBurra((e) =>
    RUTAS.filter((r) => selectores.rutaCancelada(e, r.id))
      .map((r) => r.id)
      .join(","),
  );

  // «Reiniciar demo» (aquí o en otra ventana) devuelve el contador de ids y el reloj
  // hacia atrás: se limpian filtros y selección para no quedar sobre datos viejos.
  const siguienteId = useBurra((e) => e.siguienteId);
  const reloj = useBurra((e) => e.reloj);
  const epoca = useSyncExternalStore(suscribirReinicios, leerEpocaReinicio, leerEpocaReinicio);
  const [previo, setPrevio] = useState({ siguienteId, reloj, epoca });
  if (previo.siguienteId !== siguienteId || previo.reloj !== reloj || previo.epoca !== epoca) {
    if (siguienteId < previo.siguienteId || reloj < previo.reloj || epoca !== previo.epoca) {
      setFiltroRuta("TODAS");
      setFiltroEstado("TODOS");
      setBusSeleccionadoId(null);
    }
    setPrevio({ siguienteId, reloj, epoca });
  }

  if (!listo) return <CargandoDemo />;

  const rutasCanceladasIds = firmaCanceladas ? firmaCanceladas.split(",") : [];

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Cabecera */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="titulo-seccion text-titulo text-acento">
            Centro de control
          </h1>
          <p className="cifras text-cuerpo-sm text-texto-suave">
            Flota de La Burra UNI · Reloj simulado {horaReloj}
          </p>
        </div>
        <ControlesSimulacion />
      </header>

      {/* Indicadores compactos */}
      <section
        aria-label="Indicadores de la flota"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Indicador
          etiqueta="Unidades en ruta"
          valor={ind.enRuta}
          detalle={`${ind.rutasActivas} de ${RUTAS.length} rutas activas`}
          tono="verde"
          textoSello="Indicadores simulados"
        />
        <Indicador
          etiqueta="Incidencias abiertas"
          valor={ind.incidenciasAbiertas}
          detalle={`${ind.conIncidencia} ${ind.conIncidencia === 1 ? "unidad" : "unidades"} con incidencia`}
          tono={ind.incidenciasAbiertas > 0 ? "rojo" : "neutro"}
          textoSello="Indicadores simulados"
        />
        <Indicador
          etiqueta="Averiadas / sin señal"
          valor={`${ind.averiadas} / ${ind.sinSenal}`}
          detalle={`${ind.detenidas} ${ind.detenidas === 1 ? "detenida" : "detenidas"} · ${ind.fueraDeServicio} fuera de servicio`}
          tono={
            ind.averiadas > 0 ? "rojo" : ind.sinSenal > 0 ? "ambar" : "neutro"
          }
          textoSello="Indicadores simulados"
        />
        <Indicador
          etiqueta="Viajes del día"
          valor={ind.viajesDelDia}
          detalle="Acumulado de la jornada"
          tono="acento"
          textoSello="Indicadores simulados"
        />
      </section>

      {/* Mapa protagonista de toda la flota + Acciones de demostración */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.65fr_1fr]">
        <section
          aria-labelledby="titulo-mapa-flota"
          className="space-y-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2
                id="titulo-mapa-flota"
                className="titulo-seccion text-subtitulo text-acento"
              >
                Mapa de flota
              </h2>
              <p className="text-nota text-texto-suave">
                Toca una unidad para ver su estado, próximo paradero y última señal simulada.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setClaveEncuadreCompleto((n) => n + 1)}
            >
              <Compass aria-hidden className="size-4" strokeWidth={1.75} />
              Ver toda la flota
            </Button>
          </div>

          {/* Leyenda de rutas con colores propios */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-nota text-texto-suave">
            {RUTAS.map((r) => (
              <span key={r.id} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: r.color }}
                />
                {r.nombre}
              </span>
            ))}
          </div>

          <MapaBurra
            rutas={RUTAS}
            rutaActivaId={filtroRuta === "TODAS" ? null : filtroRuta}
            buses={flota}
            busSeleccionadoId={busSeleccionadoId}
            alSeleccionarBus={setBusSeleccionadoId}
            rutasCanceladasIds={rutasCanceladasIds}
            etasBusSeleccionado={etasBusSeleccionado}
            claveEncuadreCompleto={claveEncuadreCompleto}
            modo="flota"
            alturaClase="h-[460px]"
            etiquetaAria="Mapa general de la flota de La Burra UNI"
          />
        </section>

        <PanelSimulacionAdmin />
      </div>

      {/* Tabla de unidades */}
      <TablaFlotaAdmin
        flota={flota}
        filtroRuta={filtroRuta}
        alCambiarFiltroRuta={(ruta) => {
          // Filtrar otra ruta es «elegir otra cosa»: se cierra la ventana de la unidad.
          setFiltroRuta(ruta);
          setBusSeleccionadoId(null);
        }}
        filtroEstado={filtroEstado}
        alCambiarFiltroEstado={setFiltroEstado}
        busSeleccionadoId={busSeleccionadoId}
        alSeleccionarBus={(id) => setBusSeleccionadoId(id)}
      />

      {/* Bandeja de incidencias */}
      <BandejaIncidenciasAdmin flota={flota} />

      {/* Publicar aviso + Historial */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FormularioAvisoAdmin />
        <HistorialSesionAdmin />
      </div>
    </div>
  );
}
