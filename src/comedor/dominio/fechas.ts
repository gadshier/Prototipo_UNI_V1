// Añadido A2. Fechas de calendario como texto `AAAA-MM-DD`, con aritmética pura (sin leer la hora
// real: «hoy» siempre entra como parámetro). Días contados desde el 1970-01-01 (algoritmo civil).

const conCeros = (n: number, cifras: number) => String(n).padStart(cifras, "0");

const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** `AAAA-MM-DD` → número de día desde el 1970-01-01. */
export function numeroDeDia(fecha: string): number {
  const [a, m, d] = fecha.split("-").map(Number);
  const y = m <= 2 ? a - 1 : a;
  const era = Math.floor(y / 400);
  const anioEra = y - era * 400;
  const diaAnio = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const diaEra = anioEra * 365 + Math.floor(anioEra / 4) - Math.floor(anioEra / 100) + diaAnio;
  return era * 146097 + diaEra - 719468;
}

/** Número de día desde el 1970-01-01 → `AAAA-MM-DD`. */
export function fechaDeNumero(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const diaEra = z - era * 146097;
  const anioEra = Math.floor((diaEra - Math.floor(diaEra / 1460) + Math.floor(diaEra / 36524) - Math.floor(diaEra / 146096)) / 365);
  const diaAnio = diaEra - (365 * anioEra + Math.floor(anioEra / 4) - Math.floor(anioEra / 100));
  const mp = Math.floor((5 * diaAnio + 2) / 153);
  const d = diaAnio - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const a = anioEra + era * 400 + (m <= 2 ? 1 : 0);
  return `${conCeros(a, 4)}-${conCeros(m, 2)}-${conCeros(d, 2)}`;
}

export function sumarDias(fecha: string, dias: number): string {
  return fechaDeNumero(numeroDeDia(fecha) + dias);
}

/** 0 = lunes … 6 = domingo. */
export function diaDeSemana(fecha: string): number {
  // El 1970-01-01 fue jueves (3).
  return (((numeroDeDia(fecha) + 3) % 7) + 7) % 7;
}

/**
 * Lunes de la semana de servicio que corresponde a `fecha`. El comedor atiende de lunes a sábado:
 * un domingo muestra la semana que empieza al día siguiente.
 */
export function lunesDeSemana(fecha: string): string {
  const dia = diaDeSemana(fecha);
  return dia === 6 ? sumarDias(fecha, 1) : sumarDias(fecha, -dia);
}

/** Los seis días de servicio (lunes a sábado) desde un lunes. */
export function diasDeServicio(lunes: string): string[] {
  return Array.from({ length: 6 }, (_, i) => sumarDias(lunes, i));
}

/** «lunes», «martes»… */
export function nombreDia(fecha: string): string {
  return DIAS[diaDeSemana(fecha)];
}

/** «23 nov» */
export function fechaCorta(fecha: string): string {
  const [, m, d] = fecha.split("-").map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)}`;
}

/** «Semana del 23 al 28 de noviembre de 2026» (o «del 30 de noviembre al 5 de diciembre de 2026»). */
export function tituloSemana(lunes: string): string {
  const sabado = sumarDias(lunes, 5);
  const [a1, m1, d1] = lunes.split("-").map(Number);
  const [a2, m2, d2] = sabado.split("-").map(Number);
  if (m1 === m2) return `Semana del ${d1} al ${d2} de ${MESES[m2 - 1]} de ${a2}`;
  const inicio = a1 === a2 ? `${d1} de ${MESES[m1 - 1]}` : `${d1} de ${MESES[m1 - 1]} de ${a1}`;
  return `Semana del ${inicio} al ${d2} de ${MESES[m2 - 1]} de ${a2}`;
}
