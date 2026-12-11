import type { Contadores, Evento } from "@/comedor/aplicacion";
import { ATENCION_CONVENCIONAL_VISIBLE } from "./interruptores";

export type FilaEntregas = { etiqueta: string; valor: number; porcentaje: number; barra: string };

/**
 * Filas de «Canales y modalidad» (O1-C3). Con la atención convencional visible: digital, convencional
 * y para llevar. Con el interruptor apagado se oculta el desglose por canal (no se borra: los datos
 * siguen en el dominio y vuelven al encender el interruptor) y se muestra el desglose por modalidad,
 * cuyas dos filas suman el total entregado (100 %).
 */
export function filasEntregas(c: Contadores, convencionalVisible = ATENCION_CONVENCIONAL_VISIBLE): FilaEntregas[] {
  const base = Math.max(1, c.entregadas);
  const pct = (v: number) => (c.entregadas === 0 ? 0 : Math.round((v / base) * 100));
  if (convencionalVisible) {
    return [
      { etiqueta: "Reserva digital", valor: c.entregadasDigital, porcentaje: pct(c.entregadasDigital), barra: "bg-acento" },
      { etiqueta: "Atención convencional", valor: c.entregadasConvencional, porcentaje: pct(c.entregadasConvencional), barra: "bg-linea-fuerte" },
      { etiqueta: "Para llevar (total)", valor: c.paraLlevar, porcentaje: pct(c.paraLlevar), barra: "bg-gris" },
    ];
  }
  const salon = c.entregadas - c.paraLlevar;
  const pSalon = pct(salon);
  return [
    { etiqueta: "Comer en el comedor", valor: salon, porcentaje: pSalon, barra: "bg-acento" },
    // Complemento exacto: los dos porcentajes suman 100 aunque haya redondeo.
    { etiqueta: "Para llevar", valor: c.paraLlevar, porcentaje: c.entregadas === 0 ? 0 : 100 - pSalon, barra: "bg-gris" },
  ];
}

/** Detalle corto del total entregado (indicador «Entregadas» y resumen de «Últimas entregas»). */
export function detalleEntregas(c: Contadores, convencionalVisible = ATENCION_CONVENCIONAL_VISIBLE): string {
  if (convencionalVisible) return `Digital ${c.entregadasDigital} · Conv. ${c.entregadasConvencional}`;
  return `En comedor ${c.entregadas - c.paraLlevar} · Para llevar ${c.paraLlevar}`;
}

/** Eventos que se muestran en la bitácora: con el interruptor apagado se ocultan las entregas convencionales. */
export function eventosVisibles(eventos: Evento[], convencionalVisible = ATENCION_CONVENCIONAL_VISIBLE): Evento[] {
  return convencionalVisible ? eventos : eventos.filter((ev) => ev.tipo !== "ENTREGA_CONVENCIONAL");
}
