"use client";

import { Bell, CalendarClock, Compass, Map as IconoMapa } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import {
  RUTAS,
  acciones,
  almacen,
  selectores,
  useBurra,
} from "@/burra/aplicacion";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";
import { useAlmacenSincronizado } from "@/compartido/estado";
import { Button } from "@/compartido/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/compartido/ui/tabs";
import { cn } from "@/compartido/utilidades/cn";
import { ControlesSimulacion } from "../componentes/ControlesSimulacion";
import { MapaBurra } from "../componentes/MapaBurra";
import { AvisosNuevos, CampanaAvisos } from "../componentes/NotificacionesAvisos";
import { PestanaAvisos } from "../componentes/PestanaAvisos";
import { PestanaHorarios } from "../componentes/PestanaHorarios";
import { TarjetaProximoBus } from "../componentes/TarjetaProximoBus";
import {
  agregarAvisosPendientes,
  atenderAvisoPendiente,
  detectarAvisosNuevos,
  leerAvisosPendientes,
  leerEpocaReinicio,
  suscribirAvisosPendientes,
  suscribirReinicios,
} from "../componentes/presentacion";

// Referencia estable para el selector cuando no hay unidad elegida.
const SIN_ETAS: ReturnType<typeof selectores.etaPorParadero> = [];

/** Vista móvil del Estudiante: Mapa («¿Dónde está mi Burra?»), Horarios y Avisos. */
export function PantallaEstudiante() {
  const listo = useAlmacenSincronizado(almacen, { sincronizarVentanas: false });

  const rutaGuardada = useBurra((e) => e.preferencias.rutaId);
  // Si lo guardado trae una ruta desconocida, se usa la primera en vez de romper la pantalla.
  const rutaId = RUTAS.some((r) => r.id === rutaGuardada)
    ? rutaGuardada
    : RUTAS[0].id;
  const paraderoId = useBurra((e) => e.preferencias.paraderoId);
  const favoritoId = useBurra((e) => e.preferencias.favorito);
  const sentido = useBurra((e) => e.preferencias.sentido);
  const siguienteId = useBurra((e) => e.siguienteId);
  const todosAvisos = useBurra((e) => e.avisos);
  const horaReloj = useBurra((e) => selectores.horaReloj(e));
  const busesRuta = useBurra((e) => selectores.busesDeRuta(e, rutaId));
  const flota = useBurra((e) => selectores.flota(e));
  const proximo = useBurra((e) =>
    selectores.proximoBus(e, rutaId, paraderoId, sentido),
  );
  const rutaCancelada = useBurra((e) => selectores.rutaCancelada(e, rutaId));
  const avisosRuta = useBurra((e) => selectores.avisosDeRuta(e, rutaId));
  const incidencias = useBurra((e) => selectores.incidencias(e, "TODAS"));
  // Texto estable (no un arreglo nuevo en cada tic) con las rutas canceladas.
  const firmaCanceladas = useBurra((e) =>
    RUTAS.filter((r) => selectores.rutaCancelada(e, r.id))
      .map((r) => r.id)
      .join(","),
  );

  const [pestana, setPestana] = useState<"mapa" | "horarios" | "avisos">("mapa");
  const [busSeleccionadoId, setBusSeleccionadoId] = useState<string | null>(null);
  const [claveEncuadreCompleto, setClaveEncuadreCompleto] = useState(0);
  const [claveRedimensionar, setClaveRedimensionar] = useState(0);

  const etasBusSeleccionado = useBurra((e) =>
    busSeleccionadoId ? selectores.etaPorParadero(e, busSeleccionadoId) : SIN_ETAS,
  );
  const idsPendientes = useSyncExternalStore(
    suscribirAvisosPendientes,
    leerAvisosPendientes,
    leerAvisosPendientes,
  );

  // «Reiniciar demo» devuelve el contador de ids y el reloj hacia atrás: la ventana
  // de la unidad se cierra para no quedar sobre datos viejos.
  const reloj = useBurra((e) => e.reloj);
  // También se cierra al elegir otro paradero por cualquier vía (mapa, selector «Tu paradero»,
  // Horarios) y con cada «Reiniciar demo» aunque el reloj aún no haya avanzado (época).
  const epoca = useSyncExternalStore(suscribirReinicios, leerEpocaReinicio, leerEpocaReinicio);
  const [previo, setPrevio] = useState({ siguienteId, reloj, paraderoId, epoca });
  if (
    previo.siguienteId !== siguienteId ||
    previo.reloj !== reloj ||
    previo.paraderoId !== paraderoId ||
    previo.epoca !== epoca
  ) {
    if (
      siguienteId < previo.siguienteId ||
      reloj < previo.reloj ||
      paraderoId !== previo.paraderoId ||
      epoca !== previo.epoca
    ) {
      setBusSeleccionadoId(null);
    }
    setPrevio({ siguienteId, reloj, paraderoId, epoca });
  }

  // Un aviso nuevo (en cualquier pestaña) queda como notificación bajo la campana
  // hasta que el estudiante la cierra o abre la lista de avisos.
  useEffect(() => {
    if (!listo) return;
    const nuevos = detectarAvisosNuevos(avisosRuta, todosAvisos, siguienteId);
    if (nuevos.length > 0) agregarAvisosPendientes(nuevos);
  }, [listo, avisosRuta, todosAvisos, siguienteId]);

  if (!listo) return <CargandoDemo />;

  const rutaActual = RUTAS.find((r) => r.id === rutaId) ?? RUTAS[0];
  const busProximoId =
    proximo.tipo === "EN_CAMINO" || proximo.tipo === "RETRASADO"
      ? proximo.busId
      : null;
  const busProximo = busProximoId
    ? (busesRuta.find((b) => b.id === busProximoId) ?? null)
    : null;

  // Solo los pendientes de la ruta visible (los de otra ruta esperan a que se cambie a ella).
  const avisosPendientes = idsPendientes
    .map((id) => avisosRuta.find((a) => a.id === id))
    .filter((a): a is (typeof avisosRuta)[number] => Boolean(a));
  const rutasCanceladasIds = firmaCanceladas ? firmaCanceladas.split(",") : [];

  const servicioActivo = !rutaCancelada && proximo.tipo !== "SIN_SERVICIO";
  const tieneUrgente = avisosRuta.some((a) => a.prioridad === "URGENTE");

  const alCambiarRuta = (nuevaRutaId: string) => {
    const res = acciones.seleccionarRuta(nuevaRutaId);
    if (!res.ok) {
      toast.error(res.mensaje);
      return;
    }
    setBusSeleccionadoId(null);
  };

  const alCambiarPestana = (valor: string) => {
    const siguiente = valor as "mapa" | "horarios" | "avisos";
    setPestana(siguiente);
    setBusSeleccionadoId(null);
    if (siguiente === "avisos") {
      for (const aviso of avisosPendientes) atenderAvisoPendiente(aviso.id);
    }
    if (siguiente === "mapa") {
      setClaveRedimensionar((n) => n + 1);
    }
  };

  const abrirAvisos = () => alCambiarPestana("avisos");

  const alElegirParaderoDesdeHorarios = (idParadero: string) => {
    const res = acciones.seleccionarParadero(idParadero);
    if (!res.ok) {
      toast.error(res.mensaje);
      return;
    }
    setPestana("mapa");
    setClaveRedimensionar((n) => n + 1);
  };

  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      {/* Cabecera compacta móvil */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-titulo font-bold leading-tight text-texto">
            ¿Dónde está mi Burra?
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="cifras text-nota text-texto-suave">
              Reloj simulado · {horaReloj}
            </p>
            <ChipEstado
              tono={servicioActivo ? "verde" : "rojo"}
              texto={servicioActivo ? "En servicio" : "Sin servicio"}
            />
          </div>
        </div>
        <CampanaAvisos
          cantidad={avisosRuta.length}
          hayUrgente={tieneUrgente}
          hayNuevos={avisosPendientes.length > 0}
          alAbrir={abrirAvisos}
        />
      </header>

      <AvisosNuevos
        avisos={avisosPendientes}
        alCerrar={atenderAvisoPendiente}
        alVerTodos={abrirAvisos}
      />

      {/* Selector de las cuatro rutas: rejilla 2 × 2 para que la ruta elegida siempre se vea */}
      <section aria-label="Rutas disponibles" className="space-y-1.5">
        <div className="grid grid-cols-2 gap-2">
          {RUTAS.map((ruta) => {
            const activa = ruta.id === rutaActual.id;
            const cancelada = rutasCanceladasIds.includes(ruta.id);
            return (
              <button
                key={ruta.id}
                type="button"
                aria-pressed={activa}
                onClick={() => alCambiarRuta(ruta.id)}
                className={cn(
                  "flex min-h-11 min-w-0 items-center gap-2 rounded-control border px-3 py-2 text-left text-cuerpo-sm font-semibold leading-tight transition-colors duration-150",
                  activa
                    ? "border-acento bg-acento-suave text-acento-fuerte"
                    : "border-linea bg-superficie text-texto hover:bg-hundida",
                )}
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: ruta.color }}
                />
                <span className="min-w-0">
                  {ruta.nombre}
                  {cancelada && (
                    <span className="block text-nota font-semibold text-rojo-texto">
                      Ruta cancelada
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {!rutaActual.recorridoConfirmado && (
          <p className="text-nota text-texto-suave">
            Recorrido referencial, por validar con Transporte
          </p>
        )}
      </section>

      {/* Pestañas Mapa / Horarios / Avisos */}
      <Tabs
        value={pestana}
        onValueChange={alCambiarPestana}
        className="flex flex-1 flex-col gap-3"
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="mapa">
            <IconoMapa aria-hidden className="size-4" strokeWidth={1.75} />
            Mapa
          </TabsTrigger>
          <TabsTrigger value="horarios">
            <CalendarClock aria-hidden className="size-4" strokeWidth={1.75} />
            Horarios
          </TabsTrigger>
          {/* El contador de avisos está en la campana de arriba: un solo número. */}
          <TabsTrigger value="avisos">
            <Bell aria-hidden className="size-4" strokeWidth={1.75} />
            Avisos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mapa" className="space-y-3">
          {/* Mapa protagonista */}
          <div className="relative">
            <MapaBurra
              rutas={RUTAS}
              rutaActivaId={rutaActual.id}
              buses={busesRuta}
              paraderoSeleccionadoId={paraderoId}
              busProximoId={busProximoId}
              busSeleccionadoId={busSeleccionadoId}
              alSeleccionarBus={setBusSeleccionadoId}
              alSeleccionarParadero={(id) => {
                // Elegir un paradero es «elegir otra cosa»: se cierra la ventana de la unidad.
                setBusSeleccionadoId(null);
                const res = acciones.seleccionarParadero(id);
                if (!res.ok) toast.error(res.mensaje);
              }}
              rutasCanceladasIds={rutasCanceladasIds}
              etasBusSeleccionado={etasBusSeleccionado}
              claveEncuadreCompleto={claveEncuadreCompleto}
              claveRedimensionar={claveRedimensionar}
              modo="estudiante"
              alturaClase="h-[340px]"
              etiquetaAria={`Mapa de la ruta ${rutaActual.nombre}`}
            />

            <Button
              type="button"
              variant="outline"
              onClick={() => setClaveEncuadreCompleto((n) => n + 1)}
              className="absolute top-3 right-3 z-[400] bg-superficie/95 shadow-2"
              data-mapa-reservado
            >
              <Compass aria-hidden className="size-4" strokeWidth={1.75} />
              Ver ruta completa
            </Button>
          </div>

          <ControlesSimulacion />

          <TarjetaProximoBus
            ruta={rutaActual}
            paraderoId={paraderoId}
            favoritoId={favoritoId}
            sentido={sentido}
            proximo={proximo}
            busProximo={busProximo}
            rutaCancelada={rutaCancelada}
          />
        </TabsContent>

        <TabsContent value="horarios">
          <PestanaHorarios
            ruta={rutaActual}
            paraderoSeleccionadoId={paraderoId}
            favoritoId={favoritoId}
            sentido={sentido}
            alElegirParadero={alElegirParaderoDesdeHorarios}
          />
        </TabsContent>

        <TabsContent value="avisos">
          <PestanaAvisos
            avisos={avisosRuta}
            incidencias={incidencias}
            flota={flota}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
