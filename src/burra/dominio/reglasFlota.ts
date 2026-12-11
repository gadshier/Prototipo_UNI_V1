import { nombreRutaDe } from "./comun";
import {
  INTERVALO_MANTENIMIENTO_H,
  UMBRAL_DESVIO_CONSUMO_PCT,
  UMBRAL_VENCE_PRONTO_H,
} from "./constantes";
import { estadoMostrado } from "./simulador";
import type {
  EstadoBurra,
  EstadoMantenimiento,
  FilaFlotaMantenimiento,
  ResumenFlotaMantenimiento,
  Ruta,
} from "./tipos";

function redondear1(valor: number): number {
  return Math.round(valor * 10) / 10;
}

/** Clasifica el mantenimiento preventivo según las horas restantes hasta el próximo hito. */
export function clasificarMantenimiento(horasRestantes: number): EstadoMantenimiento {
  if (horasRestantes <= 0) return "VENCIDO";
  if (horasRestantes <= UMBRAL_VENCE_PRONTO_H) return "VENCE_PRONTO";
  return "AL_DIA";
}

/** Calcula la tabla y métricas de Flota y mantenimiento a partir del estado vivo y los registros. */
export function resumenFlotaMantenimiento(
  estado: EstadoBurra,
  rutas: Ruta[],
): ResumenFlotaMantenimiento {
  const porBus = new Map(estado.mantenimientoFlota.map((r) => [r.busId, r]));
  const consumosValidos = estado.buses
    .map((b) => porBus.get(b.id)?.consumoGalHora)
    .filter((c): c is number => typeof c === "number" && Number.isFinite(c) && c > 0);

  const promedioRaw =
    consumosValidos.length > 0
      ? consumosValidos.reduce((acc, c) => acc + c, 0) / consumosValidos.length
      : 0;
  const promedioConsumoGalHora = redondear1(promedioRaw);

  let vencidos = 0;
  let vencePronto = 0;
  let chequeoOk = 0;
  let unidadesDesviadas = 0;

  const filas: FilaFlotaMantenimiento[] = estado.buses.map((bus) => {
    const reg = porBus.get(bus.id);
    const horometro = reg ? redondear1(reg.horometro) : 0;
    const ultimoMantenimientoH = reg ? reg.ultimoMantenimientoH : 0;
    const proximoMantenimientoH = ultimoMantenimientoH + INTERVALO_MANTENIMIENTO_H;
    const horasParaMantenimiento = redondear1(proximoMantenimientoH - horometro);
    const estadoMantenimiento = clasificarMantenimiento(horasParaMantenimiento);
    const ultimoChequeo = reg?.ultimoChequeo ?? "OK";
    const consumoGalHora = reg ? redondear1(reg.consumoGalHora) : 0;
    const desvioConsumoPct =
      promedioRaw > 0
        ? Math.round(((consumoGalHora - promedioRaw) / promedioRaw) * 100)
        : 0;
    const consumoDesviado = desvioConsumoPct >= UMBRAL_DESVIO_CONSUMO_PCT;

    if (estadoMantenimiento === "VENCIDO") vencidos += 1;
    if (estadoMantenimiento === "VENCE_PRONTO") vencePronto += 1;
    if (ultimoChequeo === "OK") chequeoOk += 1;
    if (consumoDesviado) unidadesDesviadas += 1;

    return {
      busId: bus.id,
      numeroUnidad: bus.numeroUnidad,
      tipo: bus.tipo,
      rutaId: bus.rutaId,
      nombreRuta: nombreRutaDe(rutas, bus.rutaId),
      conductor: bus.conductor,
      estadoMostrado: estadoMostrado(bus, estado),
      horometro,
      proximoMantenimientoH,
      horasParaMantenimiento,
      estadoMantenimiento,
      ultimoChequeo,
      chequeoObservaciones: reg?.chequeoObservaciones ?? 0,
      chequeoNota: reg?.chequeoNota ?? "",
      horaChequeo: reg?.horaChequeo ?? estado.reloj,
      consumoGalHora,
      desvioConsumoPct,
      consumoDesviado,
    };
  });

  return {
    filas,
    promedioConsumoGalHora,
    vencidos,
    vencePronto,
    chequeoOk,
    unidadesDesviadas,
  };
}
