"use client";

import { useMemo } from "react";
import {
  RUTAS,
  almacen,
  selectores,
  useBurra,
  type Incidencia,
} from "@/burra/aplicacion";
import { CargandoDemo } from "@/compartido/componentes/CargandoDemo";
import { Indicador } from "@/compartido/componentes/Indicador";
import { useAlmacenSincronizado } from "@/compartido/estado";
import { ControlesSimulacion } from "../componentes/ControlesSimulacion";
import {
  GraficoEstadoFlota,
  type PuntoEstadoFlota,
} from "../componentes/GraficoEstadoFlota";
import {
  GraficoIncidenciasTipo,
  type PuntoIncidenciasTipo,
} from "../componentes/GraficoIncidenciasTipo";
import { PanelRetrasosAlcance } from "../componentes/PanelRetrasosAlcance";
import { ResumenOperacionRutas } from "../componentes/ResumenOperacionRutas";
import {
  ETIQUETA_ESTADO_BUS,
  ETIQUETA_TIPO_INCIDENCIA,
} from "../componentes/presentacion";

const TIPOS_INCIDENCIA: Incidencia["tipo"][] = [
  "AVERIA",
  "RETRASO",
  "DESVIO",
  "CANCELACION",
];

function plural(n: number, singular: string, pluralForma: string): string {
  return n === 1 ? singular : pluralForma;
}

/** Pantalla de indicadores operativos del panel de Transporte (ESPEC §7.7). */
export function PantallaAdminIndicadores() {
  const listo = useAlmacenSincronizado(almacen, { sincronizarVentanas: false });

  const ind = useBurra((e) => selectores.indicadores(e));
  const flota = useBurra((e) => selectores.flota(e));
  const incidenciasAbiertas = useBurra((e) =>
    selectores.incidencias(e, "ABIERTAS"),
  );
  const incidenciasCerradas = useBurra((e) =>
    selectores.incidencias(e, "CERRADAS"),
  );
  const todasIncidencias = useBurra((e) => selectores.incidencias(e, "TODAS"));
  const reemplazos = useBurra((e) =>
    selectores.busesDisponiblesParaReemplazo(e),
  );
  const horaReloj = useBurra((e) => selectores.horaReloj(e));

  const unidadesRetrasadas = useMemo(
    () => flota.filter((b) => b.estadoMostrado === "RETRASADO"),
    [flota],
  );

  const enRutaSinRetraso = useMemo(
    () => flota.filter((b) => b.estadoMostrado === "EN_RUTA").length,
    [flota],
  );

  const cantidadRetrasadas = unidadesRetrasadas.length;

  const maxMinutosRetraso = useMemo(
    () =>
      unidadesRetrasadas.reduce((maximo, bus) => {
        const segundos = Number.isFinite(bus.retrasoRestante)
          ? Math.max(0, bus.retrasoRestante)
          : 0;
        const minutos = Math.max(1, Math.ceil(segundos / 60));
        return Math.max(maximo, minutos);
      }, 0),
    [unidadesRetrasadas],
  );

  const datosEstadoFlota = useMemo<PuntoEstadoFlota[]>(
    () => [
      {
        clave: "EN_RUTA",
        etiqueta: ETIQUETA_ESTADO_BUS.EN_RUTA,
        unidades: enRutaSinRetraso,
        color: "var(--estado-verde)",
      },
      {
        clave: "RETRASADO",
        etiqueta: ETIQUETA_ESTADO_BUS.RETRASADO,
        unidades: cantidadRetrasadas,
        color: "var(--estado-ambar)",
      },
      {
        clave: "AVERIADO",
        etiqueta: ETIQUETA_ESTADO_BUS.AVERIADO,
        unidades: ind.averiadas,
        color: "var(--estado-rojo)",
      },
      {
        clave: "SIN_SENAL",
        etiqueta: ETIQUETA_ESTADO_BUS.SIN_SENAL,
        unidades: ind.sinSenal,
        color: "var(--estado-gris)",
      },
      {
        clave: "DETENIDO",
        etiqueta: ETIQUETA_ESTADO_BUS.DETENIDO,
        unidades: ind.detenidas,
        color: "var(--linea-fuerte)",
      },
      {
        clave: "FUERA_DE_SERVICIO",
        etiqueta: ETIQUETA_ESTADO_BUS.FUERA_DE_SERVICIO,
        unidades: ind.fueraDeServicio,
        color: "var(--estado-gris-texto)",
      },
    ],
    [
      enRutaSinRetraso,
      cantidadRetrasadas,
      ind.averiadas,
      ind.sinSenal,
      ind.detenidas,
      ind.fueraDeServicio,
    ],
  );

  const datosIncidenciasTipo = useMemo<PuntoIncidenciasTipo[]>(() => {
    const conteo: Record<
      Incidencia["tipo"],
      { abiertas: number; resueltas: number }
    > = {
      AVERIA: { abiertas: 0, resueltas: 0 },
      RETRASO: { abiertas: 0, resueltas: 0 },
      DESVIO: { abiertas: 0, resueltas: 0 },
      CANCELACION: { abiertas: 0, resueltas: 0 },
    };

    for (const inc of todasIncidencias) {
      const registro = conteo[inc.tipo];
      if (!registro) continue;
      if (inc.estado === "RESUELTA") {
        registro.resueltas += 1;
      } else {
        registro.abiertas += 1;
      }
    }

    return TIPOS_INCIDENCIA.map((tipo) => ({
      tipo,
      etiqueta: ETIQUETA_TIPO_INCIDENCIA[tipo],
      abiertas: conteo[tipo].abiertas,
      resueltas: conteo[tipo].resueltas,
    }));
  }, [todasIncidencias]);

  if (!listo) return <CargandoDemo />;

  const detalleRetrasos =
    cantidadRetrasadas === 0
      ? "Sin retrasos activos en la flota"
      : cantidadRetrasadas === 1
        ? `Unidad ${unidadesRetrasadas[0].numeroUnidad} · ${maxMinutosRetraso} min de demora`
        : `${cantidadRetrasadas} unidades retrasadas · hasta ${maxMinutosRetraso} min`;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="titulo-seccion text-titulo text-acento">
            Indicadores de flota
          </h1>
          <p className="cifras text-cuerpo-sm text-texto-suave">
            Operación en vivo de La Burra UNI · Reloj simulado {horaReloj}
          </p>
        </div>
        <ControlesSimulacion />
      </header>

      <section
        aria-label="Indicadores operativos de la flota"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Indicador
          etiqueta="Unidades en ruta"
          valor={ind.enRuta}
          detalle={`${ind.rutasActivas} de ${RUTAS.length} rutas activas`}
          tono={ind.enRuta > 0 ? "verde" : "gris"}
          textoSello="Indicadores simulados"
        />
        <Indicador
          etiqueta="Unidades con retraso"
          valor={cantidadRetrasadas}
          detalle={detalleRetrasos}
          tono={cantidadRetrasadas > 0 ? "ambar" : "verde"}
          textoSello="Indicadores simulados"
        />
        <Indicador
          etiqueta="Incidencias abiertas"
          valor={ind.incidenciasAbiertas}
          detalle={`${incidenciasCerradas.length} ${plural(incidenciasCerradas.length, "resuelta", "resueltas")} · ${ind.conIncidencia} ${plural(ind.conIncidencia, "unidad afectada", "unidades afectadas")}`}
          tono={ind.incidenciasAbiertas > 0 ? "rojo" : "neutro"}
          textoSello="Indicadores simulados"
        />
        <Indicador
          etiqueta="Viajes del día"
          valor={ind.viajesDelDia}
          detalle={`${ind.averiadas} ${plural(ind.averiadas, "averiada", "averiadas")} · ${ind.sinSenal} sin señal · ${reemplazos.length} de reemplazo`}
          tono="acento"
          textoSello="Indicadores simulados"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.65fr_1fr]">
        <GraficoEstadoFlota
          datos={datosEstadoFlota}
          totalUnidades={flota.length}
        />
        <ResumenOperacionRutas
          flota={flota}
          incidenciasAbiertas={incidenciasAbiertas}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_1fr]">
        <GraficoIncidenciasTipo
          datos={datosIncidenciasTipo}
          totalAbiertas={incidenciasAbiertas.length}
          totalResueltas={incidenciasCerradas.length}
        />
        <PanelRetrasosAlcance
          unidadesRetrasadas={unidadesRetrasadas}
          reemplazosDisponibles={reemplazos}
        />
      </div>
    </div>
  );
}
