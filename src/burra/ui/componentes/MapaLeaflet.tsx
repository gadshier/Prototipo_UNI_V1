"use client";

import "leaflet/dist/leaflet.css";
import "./mapa-burra.css";

import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AttributionControl,
  MapContainer,
  useMap,
  useMapEvents,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  ZoomControl,
} from "react-leaflet";
import { ATRIBUCION_MAPA } from "@/burra/aplicacion";
import { cn } from "@/compartido/utilidades/cn";
import { CapaBusesLeaflet } from "./CapaBusesLeaflet";
import { ControlVistaMapa } from "./ControlVistaMapa";
import type { PropsMapaBurra } from "./MapaBurra";
import { VentanaBusMapa, type EtaParadero } from "./VentanaBusMapa";

const SIN_ETAS: EtaParadero[] = [];

const CENTRO_LIMA_UNI: [number, number] = [-12.017, -77.049];

// Puerta 5 UNI: destino común de las cuatro rutas (último paradero de cada trazado).
const ICONO_DESTINO_UNI = L.divIcon({
  className: "burra-marcador-destino",
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  html: `<div class="burra-destino" aria-hidden="true"><span>UNI</span></div>`,
});

function crearIconoParaderoSeleccionado(colorRuta: string): L.DivIcon {
  return L.divIcon({
    className: "burra-marcador-paradero",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div class="burra-paradero-pin"><span class="burra-paradero-circulo" style="background:${colorRuta};"></span></div>`,
  });
}

/**
 * Paradero no seleccionado: punto de 14 px dentro de una zona táctil de 44 px
 * (el CircleMarker de radio 6 era difícil de tocar en el celular).
 */
function crearIconoParadero(colorRuta: string): L.DivIcon {
  return L.divIcon({
    className: "burra-marcador-paradero",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div class="burra-paradero-pin"><span class="burra-paradero-punto" style="border-color:${colorRuta};"></span></div>`,
  });
}

/** Crédito de la biblioteca de mapas, sin la bandera ni el título en inglés de Leaflet. */
const PREFIJO_ATRIBUCION =
  '<a href="https://leafletjs.com" title="Biblioteca de mapas Leaflet" target="_blank" rel="noopener noreferrer">Leaflet</a>';

/** Entrega la instancia del mapa a su contenedor (para resolver toques ambiguos). */
function RefMapa({ mapaDestinoRef }: { mapaDestinoRef: { current: L.Map | null } }) {
  const mapa = useMap();
  useEffect(() => {
    mapaDestinoRef.current = mapa;
    return () => {
      mapaDestinoRef.current = null;
    };
  }, [mapa, mapaDestinoRef]);
  return null;
}

/** Tocar el fondo del mapa cierra la ventana de la unidad (como un globo de Leaflet). */
export function CerrarVentanaAlTocarMapa({ alTocar }: { alTocar: { current: () => void } }) {
  // Objeto estable: `useMapEvents` vuelve a enganchar el oyente si cambia su identidad.
  const eventos = useMemo(() => ({ click: () => alTocar.current() }), [alTocar]);
  useMapEvents(eventos);
  return null;
}

/** Implementación Leaflet del mapa reutilizable de La Burra UNI (solo cliente). */
export default function MapaLeaflet({
  rutas,
  rutaActivaId,
  buses,
  paraderoSeleccionadoId,
  busProximoId,
  busSeleccionadoId,
  alSeleccionarBus,
  alSeleccionarParadero,
  rutasCanceladasIds,
  etasBusSeleccionado = SIN_ETAS,
  claveEncuadreCompleto = 0,
  claveRedimensionar = 0,
  modo,
  alturaClase = "h-[340px]",
  etiquetaAria,
}: PropsMapaBurra) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const [sinTeselas, setSinTeselas] = useState(false);
  // Basta con que una tesela cargue para no mostrar el aviso de «sin conexión»:
  // así no parpadea con una red lenta o con alguna tesela suelta que falle.
  const algunaTeselaCargadaRef = useRef(false);
  // Manejadores estables: react-leaflet desengancha y vuelve a enganchar los eventos
  // si recibe un objeto nuevo, y el mapa se vuelve a dibujar en cada tic del reloj.
  const alSeleccionarParaderoRef = useRef(alSeleccionarParadero);
  const alSeleccionarBusRef = useRef(alSeleccionarBus);
  useEffect(() => {
    alSeleccionarParaderoRef.current = alSeleccionarParadero;
    alSeleccionarBusRef.current = alSeleccionarBus;
  }, [alSeleccionarParadero, alSeleccionarBus]);

  const eventosTeselas = useMemo<L.LeafletEventHandlerFnMap>(
    () => ({
      tileerror: () => {
        if (!algunaTeselaCargadaRef.current) setSinTeselas(true);
      },
      tileload: () => {
        algunaTeselaCargadaRef.current = true;
        setSinTeselas(false);
      },
    }),
    [],
  );
  // Elegida con el teclado, la ventana de la unidad recibe el foco al abrirse.
  const enfocarVentanaRef = useRef(false);
  // Sube con cada apertura por teclado: enfoca la ventana aunque ya estuviera abierta con el ratón.
  const [claveEnfoqueTeclado, setClaveEnfoqueTeclado] = useState(0);
  const alSeleccionarBusEstable = useMemo(
    () => (id: string, origen: "teclado" | "puntero") => {
      enfocarVentanaRef.current = origen === "teclado";
      if (origen === "teclado") setClaveEnfoqueTeclado((n) => n + 1);
      alSeleccionarBusRef.current?.(id);
    },
    [],
  );
  const hayBusSeleccionado = Boolean(busSeleccionadoId);
  const cerrarVentanaRef = useRef(() => {});
  useEffect(() => {
    cerrarVentanaRef.current = () => {
      if (hayBusSeleccionado) alSeleccionarBusRef.current?.(null);
    };
  }, [hayBusSeleccionado]);
  const cerrarVentanaEstable = useMemo(() => () => alSeleccionarBusRef.current?.(null), []);

  const rutasVisibles = useMemo(() => {
    if (modo === "estudiante" && rutaActivaId) {
      return rutas.filter((r) => r.id === rutaActivaId);
    }
    return rutas;
  }, [modo, rutas, rutaActivaId]);

  // Una sola ventana: la de la unidad elegida, si sigue en el mapa (si cambia de ruta,
  // queda reemplazada o se reinicia la demo y ya no está, la ventana se retira).
  const busSeleccionado = busSeleccionadoId
    ? (buses.find((b) => b.id === busSeleccionadoId) ?? null)
    : null;

  const rutaActiva = useMemo(
    () => rutas.find((r) => r.id === rutaActivaId) ?? rutas[0],
    [rutas, rutaActivaId],
  );

  const destinoUni = rutaActiva?.paraderos[rutaActiva.paraderos.length - 1] ?? null;

  const iconoParaderoActivo = useMemo(
    () => crearIconoParaderoSeleccionado(rutaActiva?.color ?? "var(--acento)"),
    [rutaActiva?.color],
  );
  const iconoParadero = useMemo(
    () => crearIconoParadero(rutaActiva?.color ?? "var(--acento)"),
    [rutaActiva?.color],
  );

  const mapaRef = useRef<L.Map | null>(null);
  const eventosParaderos = useMemo(() => {
    const paraderos = rutaActiva?.paraderos ?? [];
    // Con el mapa alejado, las zonas táctiles de 44 px de paraderos vecinos se
    // superponen: gana el paradero cuyo punto está más cerca del toque.
    const elegir = (porDefecto: string, e: L.LeafletMouseEvent) => {
      const mapa = mapaRef.current;
      // En un marcador, Leaflet entrega en containerPoint la posición del propio
      // marcador, no la del toque: se calcula desde el evento original.
      if (!mapa || !e.originalEvent) return porDefecto;
      const toque = mapa.mouseEventToContainerPoint(e.originalEvent);
      let mejor = porDefecto;
      let menor = Infinity;
      for (const p of paraderos) {
        const d = mapa.latLngToContainerPoint(p.posicion).distanceTo(toque);
        if (d < menor) {
          menor = d;
          mejor = p.id;
        }
      }
      return menor <= 22 ? mejor : porDefecto;
    };
    return new Map<string, L.LeafletEventHandlerFnMap>(
      paraderos.map((p) => [
        p.id,
        {
          // Con ratón, el foco al pulsar desplazaba el panel antes de soltar y el clic
          // se perdía; se evita ese foco (con Tab el marcador sigue siendo enfocable).
          mousedown: (e: L.LeafletMouseEvent) => e.originalEvent.preventDefault(),
          click: (e: L.LeafletMouseEvent) =>
            alSeleccionarParaderoRef.current?.(elegir(p.id, e)),
          // Leaflet no convierte Enter o Espacio en clic en un marcador enfocado; se
          // cancela la acción del navegador para que Espacio no desplace la página.
          keydown: (e: L.LeafletKeyboardEvent) => {
            if (e.originalEvent.key === "Enter" || e.originalEvent.key === " ") {
              e.originalEvent.preventDefault();
              alSeleccionarParaderoRef.current?.(p.id);
            }
          },
        },
      ]),
    );
  }, [rutaActiva]);

  // Firma estable: el arreglo de rutas canceladas llega nuevo en cada tic del reloj.
  const firmaCanceladas = (rutasCanceladasIds ?? []).join(",");
  const canceladas = useMemo(
    () => new Set(firmaCanceladas ? firmaCanceladas.split(",") : []),
    [firmaCanceladas],
  );

  // Una ruta cancelada se dibuja aunque no sea la ruta elegida: en rojo (clase CSS,
  // el color del tema no se resuelve como atributo SVG) y sin atenuar.
  const rutasDibujadas = useMemo(
    () =>
      modo === "estudiante"
        ? rutas.filter((r) => r.id === rutaActivaId || canceladas.has(r.id))
        : rutasVisibles,
    [modo, rutas, rutaActivaId, canceladas, rutasVisibles],
  );

  const estilosRutas = useMemo(
    () =>
      new Map<string, L.PathOptions>(
        rutasDibujadas.map((ruta) => {
          if (canceladas.has(ruta.id)) {
            const esActiva = !rutaActivaId || ruta.id === rutaActivaId;
            return [
              ruta.id,
              {
                color: ruta.color,
                weight: esActiva ? 6 : 4,
                opacity: esActiva ? 0.95 : 0.8,
                dashArray: "10 8",
              },
            ];
          }
          const atenuada =
            modo === "flota" && Boolean(rutaActivaId) && ruta.id !== rutaActivaId;
          return [
            ruta.id,
            { color: ruta.color, weight: atenuada ? 3 : 5, opacity: atenuada ? 0.3 : 0.88 },
          ];
        }),
      ),
    [rutasDibujadas, modo, rutaActivaId, canceladas],
  );

  return (
    <div
      ref={contenedorRef}
      role="region"
      aria-label={etiquetaAria}
      className={cn(
        "burra-mapa relative w-full overflow-hidden rounded-tarjeta border border-linea bg-hundida",
        alturaClase,
      )}
    >
      <MapContainer
        center={CENTRO_LIMA_UNI}
        zoom={12}
        scrollWheelZoom={modo === "flota"}
        zoomSnap={0.25}
        zoomDelta={0.5}
        className="h-full w-full z-0"
        zoomControl={false}
        attributionControl={false}
        // El manejador de teclado de Leaflet enfoca el mapa al pulsar con el ratón; eso
        // desplazaba el panel de la página antes de soltar y el clic sobre un paradero
        // o una unidad se perdía. Los marcadores siguen accesibles con Tab y Enter, y el
        // zoom con los botones «Acercar» y «Alejar».
        keyboard={false}
      >
        {/* Controles propios para que todo lo que se lee o se escucha esté en español. */}
        <ZoomControl position="topleft" zoomInTitle="Acercar" zoomOutTitle="Alejar" />
        <AttributionControl position="bottomright" prefix={PREFIJO_ATRIBUCION} />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={ATRIBUCION_MAPA}
          eventHandlers={eventosTeselas}
        />

        <RefMapa mapaDestinoRef={mapaRef} />

        <ControlVistaMapa
          rutas={rutas}
          rutaActivaId={rutaActivaId}
          buses={buses}
          paraderoSeleccionadoId={paraderoSeleccionadoId}
          busProximoId={busProximoId}
          claveEncuadreCompleto={claveEncuadreCompleto}
          claveRedimensionar={claveRedimensionar}
          modo={modo}
          contenedorRef={contenedorRef}
        />

        {rutasDibujadas.map((ruta) => {
          const cancelada = canceladas.has(ruta.id);
          // La clave cambia con la cancelación: Leaflet no actualiza la clase de un
          // trazado ya dibujado y el rótulo de react-leaflet no se puede modificar.
          return (
            <Polyline
              key={`${ruta.id}-${cancelada ? "cancelada" : "normal"}`}
              positions={ruta.trazado}
              pathOptions={estilosRutas.get(ruta.id)}
              // La clase va como opción de creación: `pathOptions` solo cambia el estilo.
              className={cancelada ? "burra-ruta-cancelada" : undefined}
            >
              {cancelada && (
                <Tooltip
                  permanent
                  direction="center"
                  className="burra-rotulo-cancelada"
                >
                  Ruta cancelada{modo === "flota" || ruta.id !== rutaActivaId ? ` · ${ruta.nombre}` : ""}
                </Tooltip>
              )}
            </Polyline>
          );
        })}

        {modo === "estudiante" &&
          rutaActiva?.paraderos.map((paradero) => {
            const seleccionado = paradero.id === paraderoSeleccionadoId;
            // Un solo marcador por paradero (react-leaflet actualiza icono y orden). Solo
            // el elegido lleva rótulo, siempre fijo: un rótulo flotante de Leaflet deja
            // oyentes de foco en el marcador que luego cerrarían el rótulo fijo.
            return (
              <Marker
                key={paradero.id}
                position={paradero.posicion}
                icon={seleccionado ? iconoParaderoActivo : iconoParadero}
                zIndexOffset={seleccionado ? 120 : 0}
                title={paradero.nombre}
                eventHandlers={eventosParaderos.get(paradero.id)}
              >
                {seleccionado && (
                  <Tooltip direction="top" offset={[0, -14]} permanent>
                    <span className="text-nota font-semibold">{paradero.nombre}</span>
                  </Tooltip>
                )}
              </Marker>
            );
          })}

        {destinoUni && (
          <Marker
            position={destinoUni.posicion}
            icon={ICONO_DESTINO_UNI}
            interactive={false}
            keyboard={false}
            zIndexOffset={100}
          />
        )}

        <CerrarVentanaAlTocarMapa alTocar={cerrarVentanaRef} />

        <CapaBusesLeaflet
          compacto={modo === "flota"}
          buses={buses}
          busSeleccionadoId={busSeleccionadoId}
          busProximoId={busProximoId}
          alSeleccionarBus={alSeleccionarBusEstable}
        />
      </MapContainer>

      {busSeleccionado && (
        <VentanaBusMapa
          key="ventana-bus"
          bus={busSeleccionado}
          etas={etasBusSeleccionado}
          rutaCancelada={canceladas.has(busSeleccionado.rutaId)}
          conUltimaSenal={modo === "flota"}
          contenedorRef={contenedorRef}
          enfocarAlAbrirRef={enfocarVentanaRef}
          claveEnfoqueTeclado={claveEnfoqueTeclado}
          alCerrar={cerrarVentanaEstable}
        />
      )}

      {sinTeselas && (
        <div
          role="status"
          className="pointer-events-none absolute bottom-8 left-2 z-[400] rounded-sm border border-linea bg-superficie/95 px-2.5 py-1 text-nota text-texto-suave shadow-1"
        >
          Mapa base no disponible sin conexión
        </div>
      )}
    </div>
  );
}
