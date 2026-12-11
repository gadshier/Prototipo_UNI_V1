// Añadido A2. «Menús por fecha»: reglas puras del estado de cada menú del calendario.
// Borrador → Programado (se publica el día anterior a las 18:00) → Publicado → Servido (días pasados).
// Solo se guarda lo editado; lo demás se deriva de la fecha. «Hoy» y la hora entran como parámetro.
// Estas reglas no tocan reservas, contadores, bitácora ni reloj: el Centro de control no cambia.
import { fechaCorta, nombreDia, numeroDeDia, sumarDias } from "./fechas";
import type {
  AccionMenu,
  EstadoComedor,
  EstadoMenu,
  EstadoMenuGuardado,
  MenuGuardado,
  Motivo,
  PlatosMenu,
  Resultado,
  TipoServicio,
} from "./tipos";

/** Hora de publicación automática del menú programado: 18:00 del día anterior. */
export const HORA_PUBLICACION = 18 * 60;

export const MENSAJE_DIA_SERVIDO = "Los días servidos solo se leen";
export const MENSAJE_YA_PUBLICADO = "Este menú ya está publicado: corrige y usa «Publicar ahora»";
export const MENSAJE_HORA_PASADA = "Ya pasó la hora de publicación (18:00 del día anterior): usa «Publicar ahora»";
export const MENSAJE_SIN_PRINCIPAL = "Escribe el plato principal";

export const claveMenu = (fecha: string, tipo: TipoServicio) => `${fecha}|${tipo}`;

const diasDesdeHoy = (fecha: string, hoy: string) => numeroDeDia(fecha) - numeroDeDia(hoy);

/** Menús editados guardados (tolerante: si lo guardado no es un objeto, no hay ediciones). */
export function menusGuardados(e: EstadoComedor): Record<string, MenuGuardado> {
  const m = e.menusPorFecha;
  return typeof m === "object" && m !== null && !Array.isArray(m) ? m : {};
}

/**
 * Estado con que arranca cada menú sin editar, según su distancia a hoy: hasta mañana, publicado
 * (los días pasados se muestran como servidos); los dos días siguientes, programados; después, borrador.
 */
export function estadoInicialMenu(fecha: string, hoy: string): EstadoMenuGuardado {
  const dias = diasDesdeHoy(fecha, hoy);
  if (dias <= 1) return "PUBLICADO";
  if (dias <= 3) return "PROGRAMADO";
  return "BORRADOR";
}

/** `true` si ya pasó el momento de publicación del menú (18:00 del día anterior, con el reloj demo). */
export function publicacionVencida(fecha: string, hoy: string, reloj: number): boolean {
  const dias = diasDesdeHoy(fecha, hoy);
  return dias <= 0 || (dias === 1 && reloj >= HORA_PUBLICACION);
}

/** Estado que se muestra: «Servido» en días pasados; un programado cuya hora pasó, «Publicado». */
export function estadoMenuMostrado(guardado: EstadoMenuGuardado, fecha: string, hoy: string, reloj: number): EstadoMenu {
  if (diasDesdeHoy(fecha, hoy) < 0) return "SERVIDO";
  if (guardado === "PROGRAMADO" && publicacionVencida(fecha, hoy, reloj)) return "PUBLICADO";
  return guardado;
}

/** Motivo por el que una acción no se puede aplicar a un menú en su estado mostrado, o `null` si se puede. */
export function motivoAccionMenu(
  mostrado: EstadoMenu,
  accion: AccionMenu,
  fecha: string,
  hoy: string,
  reloj: number,
): { motivo: Motivo; mensaje: string } | null {
  if (mostrado === "SERVIDO") return { motivo: "TRANSICION_NO_PERMITIDA", mensaje: MENSAJE_DIA_SERVIDO };
  if (accion === "PUBLICAR") return null;
  if (mostrado === "PUBLICADO") return { motivo: "TRANSICION_NO_PERMITIDA", mensaje: MENSAJE_YA_PUBLICADO };
  if (accion === "PROGRAMAR" && publicacionVencida(fecha, hoy, reloj)) {
    return { motivo: "TRANSICION_NO_PERMITIDA", mensaje: MENSAJE_HORA_PASADA };
  }
  return null;
}

const DESTINO: Record<AccionMenu, EstadoMenuGuardado> = {
  BORRADOR: "BORRADOR",
  PROGRAMAR: "PROGRAMADO",
  PUBLICAR: "PUBLICADO",
};

export type DatosGuardarMenu = {
  fecha: string;
  tipo: TipoServicio;
  accion: AccionMenu;
  platos: PlatosMenu;
  /** Fecha real de hoy (`AAAA-MM-DD`). */
  hoy: string;
  /** Menú de la celda si nunca se editó (platos de muestra y estado inicial). */
  base: MenuGuardado;
};

export type SalidaMenu = { estado: EstadoComedor; resultado: Resultado<{ estadoMenu: EstadoMenu }> };

/** Guarda los platos de un menú y aplica la acción («Guardar borrador», «Programar», «Publicar ahora»). */
export function guardarMenu(e: EstadoComedor, datos: DatosGuardarMenu): SalidaMenu {
  const { fecha, tipo, accion, hoy, base } = datos;
  const clave = claveMenu(fecha, tipo);
  const guardados = menusGuardados(e);
  const actual = guardados[clave] ?? base;
  const mostrado = estadoMenuMostrado(actual.estado, fecha, hoy, e.reloj);
  const rechazo = motivoAccionMenu(mostrado, accion, fecha, hoy, e.reloj);
  if (rechazo) return { estado: e, resultado: { ok: false, ...rechazo } };

  const platos: PlatosMenu = {
    entrada: datos.platos.entrada.trim(),
    principal: datos.platos.principal.trim(),
    bebidaPostre: datos.platos.bebidaPostre.trim(),
  };
  if (!platos.principal) {
    return { estado: e, resultado: { ok: false, motivo: "MOTIVO_VACIO", mensaje: MENSAJE_SIN_PRINCIPAL } };
  }

  const nuevo: MenuGuardado = { platos, estado: DESTINO[accion] };
  return {
    estado: { ...e, menusPorFecha: { ...guardados, [clave]: nuevo } },
    resultado: { ok: true, estadoMenu: estadoMenuMostrado(nuevo.estado, fecha, hoy, e.reloj) },
  };
}

/** «Se publica el lunes 23 nov a las 18:00» (día anterior al del menú). */
export function textoPublicacion(fecha: string): string {
  const anterior = sumarDias(fecha, -1);
  return `Se publica el ${nombreDia(anterior)} ${fechaCorta(anterior)} a las 18:00`;
}
