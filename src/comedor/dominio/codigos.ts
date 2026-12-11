// Formatos de código sin azar y formato de horas.

const LETRAS_CARNET = "ABCDEFGHJK";
const PATRON_RESERVA = /^R-\d{6}$/;
const PATRON_CARNET = /^\d{8}[A-Z]$/;

const conCeros = (n: number, cifras: number) => String(n).padStart(cifras, "0");

/** Minutos desde las 00:00 → `HH:mm`. */
export function formatearHora(minutos: number): string {
  const horas = Math.floor(minutos / 60) % 24;
  return `${conCeros(horas, 2)}:${conCeros(minutos % 60, 2)}`;
}

/** Código de reserva (lo que codifica el QR): `R-` + 6 dígitos correlativos. */
export function codigoReserva(correlativo: number): string {
  return `R-${conCeros(correlativo, 6)}`;
}

/** Carnet de la semilla (lo que codifica el código de barras): `2026` + 4 dígitos + letra. */
export function carnetDe(correlativo: number): string {
  return `2026${conCeros(correlativo, 4)}${LETRAS_CARNET[correlativo % 10]}`;
}

/** Carnet de los beneficiarios que crean las simulaciones: `2027` + 4 dígitos + `F`. */
export function carnetFicticio(correlativo: number): string {
  return `2027${conCeros(correlativo, 4)}F`;
}

export type CodigoLeido = { tipo: "RESERVA" | "CARNET"; valor: string };

/** Interpreta lo que llega a la puerta: recorta, pasa a mayúsculas y reconoce el formato. */
export function leerCodigo(texto: string): CodigoLeido | null {
  const valor = texto.trim().toUpperCase();
  if (PATRON_RESERVA.test(valor)) return { tipo: "RESERVA", valor };
  if (PATRON_CARNET.test(valor)) return { tipo: "CARNET", valor };
  return null;
}

/** Número de un código de reserva (`R-000441` → 441), para ordenar. */
export function numeroDeReserva(codigo: string): number {
  return Number(codigo.slice(2));
}
