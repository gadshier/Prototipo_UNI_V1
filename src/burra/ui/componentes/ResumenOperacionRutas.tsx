"use client";

import {
  RUTAS,
  selectores,
  useBurra,
  type BusEnMapa,
  type Incidencia,
  type Ruta,
} from "@/burra/aplicacion";
import { ChipEstado } from "@/compartido/componentes/ChipEstado";

type Props = {
  flota: BusEnMapa[];
  incidenciasAbiertas: Incidencia[];
};

function plural(n: number, singular: string, pluralForma: string): string {
  return n === 1 ? singular : pluralForma;
}

function FilaRutaOperacion({
  ruta,
  flota,
  incidenciasAbiertas,
}: {
  ruta: Ruta;
  flota: BusEnMapa[];
  incidenciasAbiertas: Incidencia[];
}) {
  const cancelada = useBurra((e) => selectores.rutaCancelada(e, ruta.id));

  const unidadesRuta = flota.filter((b) => b.rutaId === ruta.id);
  const totalRuta = unidadesRuta.length;
  const enRuta = unidadesRuta.filter(
    (b) => b.estadoMostrado === "EN_RUTA" || b.estadoMostrado === "RETRASADO",
  ).length;
  const retrasadas = unidadesRuta.filter(
    (b) => b.estadoMostrado === "RETRASADO",
  ).length;
  const averiadas = unidadesRuta.filter(
    (b) => b.estadoMostrado === "AVERIADO",
  ).length;
  const sinSenal = unidadesRuta.filter(
    (b) => b.estadoMostrado === "SIN_SENAL",
  ).length;
  const abiertasRuta = incidenciasAbiertas.filter(
    (inc) => inc.rutaId === ruta.id,
  ).length;

  const porcentajeEnRuta =
    totalRuta > 0
      ? Math.min(100, Math.max(0, Math.round((enRuta / totalRuta) * 100)))
      : 0;

  const estadoChip = cancelada
    ? { tono: "rojo" as const, texto: "Cancelada" }
    : enRuta > 0
      ? { tono: "verde" as const, texto: "Operativa" }
      : { tono: "gris" as const, texto: "Sin unidades en ruta" };

  const alertas: string[] = [];
  if (retrasadas > 0) {
    alertas.push(
      `${retrasadas} ${plural(retrasadas, "retrasada", "retrasadas")}`,
    );
  }
  if (averiadas > 0) {
    alertas.push(`${averiadas} ${plural(averiadas, "averiada", "averiadas")}`);
  }
  if (sinSenal > 0) {
    alertas.push(`${sinSenal} sin señal`);
  }
  if (abiertasRuta > 0) {
    alertas.push(
      `${abiertasRuta} ${plural(abiertasRuta, "incidencia abierta", "incidencias abiertas")}`,
    );
  }

  return (
    <li className="flex flex-col gap-2 rounded-control border border-linea bg-fondo p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-2 text-cuerpo-sm font-semibold text-texto">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: ruta.color }}
          />
          <span className="truncate">{ruta.nombre}</span>
        </span>
        <ChipEstado tono={estadoChip.tono} texto={estadoChip.texto} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-nota text-texto-suave">
        <span className="cifras">
          {cancelada
            ? `Servicio suspendido (${totalRuta} ${plural(totalRuta, "unidad asignada", "unidades asignadas")})`
            : `${enRuta} de ${totalRuta} ${plural(totalRuta, "unidad", "unidades")} en ruta`}
        </span>
        <span className="cifras font-semibold text-texto">
          {cancelada ? "Sin servicio" : `${porcentajeEnRuta}%`}
        </span>
      </div>

      <div
        aria-hidden
        className="h-1.5 w-full overflow-hidden rounded-full bg-hundida"
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${cancelada ? 0 : porcentajeEnRuta}%`,
            backgroundColor: cancelada
              ? "var(--estado-rojo)"
              : "var(--acento)",
          }}
        />
      </div>

      {alertas.length > 0 && (
        <p className="cifras text-nota text-texto-suave">
          {alertas.join(" · ")}
        </p>
      )}
    </li>
  );
}

/** Estado operativo por ruta derivado de la flota e incidencias en vivo. */
export function ResumenOperacionRutas({ flota, incidenciasAbiertas }: Props) {
  return (
    <section
      aria-labelledby="titulo-operacion-rutas"
      className="flex min-w-0 flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h2
            id="titulo-operacion-rutas"
            className="titulo-seccion text-subtitulo text-acento"
          >
            Estado por ruta
          </h2>
          <p className="text-nota text-texto-suave">
            Unidades en servicio y alertas abiertas en cada recorrido
          </p>
        </div>
        <span className="shrink-0 rounded-sm border border-dashed border-linea-fuerte px-1.5 py-0.5 text-nota leading-none text-texto-suave">
          Indicadores simulados
        </span>
      </div>

      <ul className="space-y-2.5">
        {RUTAS.map((ruta) => (
          <FilaRutaOperacion
            key={ruta.id}
            ruta={ruta}
            flota={flota}
            incidenciasAbiertas={incidenciasAbiertas}
          />
        ))}
      </ul>

      <p className="text-nota text-texto-suave">
        Los viajes del día se contabilizan para toda la flota; esta vista
        muestra la distribución en vivo de unidades por ruta.
      </p>
    </section>
  );
}
