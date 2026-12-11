import type { Motivo, RespuestaRapidaConductor } from "./tipos";

/** Velocidad del bus en metros por segundo de demostración (≈29 km/h). */
export const VELOCIDAD_BUS_MPS = 8;

/** Segundos de demostración por segundo real en modo Normal. */
export const FACTOR_NORMAL = 15;

/** Segundos de demostración por segundo real en modo Rápido. */
export const FACTOR_RAPIDO = 60;

/** Intervalo real en milisegundos de cada tic del reloj. */
export const TIC_REAL_MS = 1000;

/** Periodo en segundos de demostración entre transmisiones de señal. */
export const PERIODO_SENAL_S = 10;

/** Segundos máximos sin transmitir antes de considerar el bus sin señal (> 120). */
export const UMBRAL_SIN_SENAL_S = 120;

/** Hora inicial de la demostración: 06:40:00 (segundos desde medianoche). */
export const RELOJ_INICIAL_S = 24_000;

/** Intervalo de mantenimiento preventivo en horas de horómetro (datos de ejemplo). */
export const INTERVALO_MANTENIMIENTO_H = 250;

/** Umbral de alerta «Vence pronto» en horas restantes de horómetro. */
export const UMBRAL_VENCE_PRONTO_H = 25;

/** Porcentaje sobre el promedio de flota a partir del cual se marca consumo desviado. */
export const UMBRAL_DESVIO_CONSUMO_PCT = 20;

/** Atribución obligatoria del mapa base. */
export const ATRIBUCION_MAPA = "© colaboradores de OpenStreetMap";

/** Unidad preseleccionada para el flujo principal de demostración. */
export const BUS_DEMO_ID = "u03" as const;

/** Ítems de la lista de chequeo previa al viaje del conductor (3 críticos). */
export const ITEMS_CHEQUEO_BASE: readonly {
  id: string;
  etiqueta: string;
  critico: boolean;
}[] = [
  { id: "frenos", etiqueta: "Frenos de servicio y estacionamiento", critico: true },
  { id: "luces", etiqueta: "Luces delanteras, freno e intermitentes", critico: true },
  { id: "llantas", etiqueta: "Estado y presión de llantas", critico: true },
  { id: "espejos", etiqueta: "Espejos retrovisores y parabrisas", critico: false },
  { id: "puertas", etiqueta: "Puertas de ingreso y salida", critico: false },
  { id: "extintor", etiqueta: "Extintor y botiquín de primeros auxilios", critico: false },
  { id: "documentos", etiqueta: "SOAT, revisión técnica y documentos", critico: false },
];

/** Niveles predefinidos de combustible para el registro del turno. */
export const OPCIONES_COMBUSTIBLE: readonly { valor: number; etiqueta: string }[] = [
  { valor: 100, etiqueta: "Lleno (100 %)" },
  { valor: 75, etiqueta: "3/4 (75 %)" },
  { valor: 50, etiqueta: "Medio (50 %)" },
  { valor: 25, etiqueta: "1/4 (25 %)" },
  { valor: 10, etiqueta: "Reserva (10 %)" },
];

/** Respuestas rápidas del conductor hacia los estudiantes de su ruta (sin chat). */
export const RESPUESTAS_RAPIDAS_CONDUCTOR: readonly {
  id: RespuestaRapidaConductor;
  etiqueta: string;
  prioridad: "INFORMATIVA" | "ADVERTENCIA";
}[] = [
  { id: "LLEGO_2_MIN", etiqueta: "Llego en 2 min", prioridad: "INFORMATIVA" },
  { id: "BUS_LLENO", etiqueta: "Bus lleno", prioridad: "ADVERTENCIA" },
  { id: "DESVIO", etiqueta: "Desvío", prioridad: "ADVERTENCIA" },
];

/** Mensajes comprensibles por defecto para cada código de rechazo. */
export const MENSAJES: Record<Motivo, string> = {
  NO_EXISTE: "No se encontró el elemento solicitado.",
  BUS_AVERIADO: "La unidad ya está reportada como averiada.",
  SIN_VIAJE: "La unidad no tiene un viaje en curso.",
  VIAJE_YA_INICIADO: "La unidad ya tiene un viaje en curso.",
  TRANSICION_NO_PERMITIDA: "No se puede realizar esa acción en el estado actual.",
  BUS_NO_DISPONIBLE: "La unidad elegida no está disponible como reemplazo.",
  TEXTO_VACIO: "Completa el título y el mensaje antes de publicar el aviso.",
  DATO_INVALIDO: "Revisa los valores ingresados antes de continuar.",
  UNIDAD_BLOQUEADA: "Unidad bloqueada: avisa a Transporte",
};
