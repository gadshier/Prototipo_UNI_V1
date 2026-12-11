// Añadido A2. Casos de uso y selectores de «Menús por fecha» y «No recogidos».
// No cambian reservas, contadores, bitácora ni reloj: el guion y el Centro de control siguen igual.
import * as reglas from "@/comedor/dominio";
import type {
  AccionMenu,
  DecisionNoRecogido,
  EstadoComedor,
  EstadoMenu,
  EstadoMenuGuardado,
  FilaNoRecogido,
  Menu,
  PlatosMenu,
  Resultado,
  TipoServicio,
} from "@/comedor/dominio";
import { SEGUIMIENTO_NO_RECOGIDOS, platosDeMuestra } from "@/comedor/datos";
import { almacen } from "./almacen";
import { memorizar } from "./selectores";

const conCeros = (n: number) => String(n).padStart(2, "0");

/** Fecha real de hoy (`AAAA-MM-DD`, hora local del equipo). Único punto que la lee. */
export function hoyReal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${conCeros(d.getMonth() + 1)}-${conCeros(d.getDate())}`;
}

const TIPOS: TipoServicio[] = ["DESAYUNO", "ALMUERZO", "CENA"];

export type CeldaMenu = {
  fecha: string;
  tipo: TipoServicio;
  platos: PlatosMenu;
  guardado: EstadoMenuGuardado;
  estado: EstadoMenu;
  /** Nota bajo el plato: «Falta programar», «Se publica el …», «Visible para estudiantes», «Servido». */
  nota: string;
  /** Por acción: `null` si se puede; si no, el mensaje que lo explica. */
  bloqueo: Record<AccionMenu, string | null>;
};

export type DiaSemana = { fecha: string; nombre: string; corta: string; esHoy: boolean };

export type SemanaMenus = {
  titulo: string;
  dias: DiaSemana[];
  filas: { tipo: TipoServicio; celdas: CeldaMenu[] }[];
  /** Cuántas celdas hay en cada estado mostrado. */
  resumen: Record<EstadoMenu, number>;
};

function platosDeServicio(menu: Menu): PlatosMenu {
  return { entrada: menu.entrada ?? "", principal: menu.segundo, bebidaPostre: `${menu.refresco} · ${menu.postre}` };
}

/**
 * Platos de un menú nunca editado. Hoy y mañana repiten el menú que ve el estudiante (mismo origen
 * que su pantalla, que no se reconecta); los demás días, un menú de muestra según la fecha.
 */
function platosBase(e: EstadoComedor, fecha: string, tipo: TipoServicio, hoy: string): PlatosMenu {
  const dias = reglas.numeroDeDia(fecha) - reglas.numeroDeDia(hoy);
  const fechaServicio = dias === 0 ? "HOY" : dias === 1 ? "MANANA" : null;
  const servicio = fechaServicio && e.servicios.find((s) => s.fecha === fechaServicio && s.tipo === tipo);
  return servicio ? platosDeServicio(servicio.menu) : platosDeMuestra(fecha, tipo);
}

function baseDe(e: EstadoComedor, fecha: string, tipo: TipoServicio, hoy: string) {
  return { platos: platosBase(e, fecha, tipo, hoy), estado: reglas.estadoInicialMenu(fecha, hoy) };
}

function notaDe(estado: EstadoMenu, fecha: string): string {
  switch (estado) {
    case "BORRADOR":
      return "Falta programar";
    case "PROGRAMADO":
      return reglas.textoPublicacion(fecha);
    case "PUBLICADO":
      return "Visible para estudiantes";
    case "SERVIDO":
      return "Servido";
  }
}

function celda(e: EstadoComedor, fecha: string, tipo: TipoServicio, hoy: string): CeldaMenu {
  const actual = reglas.menusGuardados(e)[reglas.claveMenu(fecha, tipo)] ?? baseDe(e, fecha, tipo, hoy);
  const estado = reglas.estadoMenuMostrado(actual.estado, fecha, hoy, e.reloj);
  const bloqueo = (accion: AccionMenu) => reglas.motivoAccionMenu(estado, accion, fecha, hoy, e.reloj)?.mensaje ?? null;
  return {
    fecha,
    tipo,
    platos: actual.platos,
    guardado: actual.estado,
    estado,
    nota: notaDe(estado, fecha),
    bloqueo: { BORRADOR: bloqueo("BORRADOR"), PROGRAMAR: bloqueo("PROGRAMAR"), PUBLICAR: bloqueo("PUBLICAR") },
  };
}

function calcularSemana(e: EstadoComedor, lunes: string, hoy: string): SemanaMenus {
  const fechas = reglas.diasDeServicio(lunes);
  const filas = TIPOS.map((tipo) => ({ tipo, celdas: fechas.map((f) => celda(e, f, tipo, hoy)) }));
  const resumen: Record<EstadoMenu, number> = { BORRADOR: 0, PROGRAMADO: 0, PUBLICADO: 0, SERVIDO: 0 };
  for (const fila of filas) for (const c of fila.celdas) resumen[c.estado]++;
  return {
    titulo: reglas.tituloSemana(lunes),
    dias: fechas.map((f) => ({ fecha: f, nombre: reglas.nombreDia(f), corta: reglas.fechaCorta(f), esHoy: f === hoy })),
    filas,
    resumen,
  };
}

export type SelectoresGestion = {
  /** Calendario de lunes a sábado de la semana que empieza en `lunes`. */
  semanaMenus(e: EstadoComedor, lunes: string, hoy: string): SemanaMenus;
  /** Reservas no recogidas con su justificación, reincidencia y decisión. */
  noRecogidos(e: EstadoComedor): FilaNoRecogido[];
};

export const selectoresGestion: SelectoresGestion = {
  semanaMenus: memorizar(calcularSemana),
  noRecogidos: memorizar((e: EstadoComedor) => reglas.filasNoRecogidos(e, SEGUIMIENTO_NO_RECOGIDOS)),
};

export type AccionesGestion = {
  guardarMenu(fecha: string, tipo: TipoServicio, accion: AccionMenu, platos: PlatosMenu, hoy?: string): Resultado<{ estadoMenu: EstadoMenu }>;
  decidirNoRecogido(codigo: string, decision: DecisionNoRecogido): Resultado<{ estadoFila: FilaNoRecogido["estado"] }>;
};

export const accionesGestion: AccionesGestion = {
  guardarMenu: (fecha, tipo, accion, platos, hoy = hoyReal()) => {
    const actual = almacen.getState();
    const salida = reglas.guardarMenu(actual, { fecha, tipo, accion, platos, hoy, base: baseDe(actual, fecha, tipo, hoy) });
    if (salida.estado !== actual) almacen.setState({ menusPorFecha: salida.estado.menusPorFecha });
    return salida.resultado;
  },
  decidirNoRecogido: (codigo, decision) => {
    const actual = almacen.getState();
    const salida = reglas.decidirNoRecogido(actual, { codigo, decision, info: SEGUIMIENTO_NO_RECOGIDOS });
    if (salida.estado !== actual) almacen.setState({ decisionesNoRecogidos: salida.estado.decisionesNoRecogidos });
    return salida.resultado;
  },
};
